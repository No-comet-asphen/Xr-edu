// Supabase Edge Function: anatomy-chat
// Supports Groq (openai/gpt-oss-120b) via GROQ_API_KEY (preferred) or OpenAI via OPENAI_API_KEY
// Deploy with: supabase functions deploy anatomy-chat
// Required secrets: GROQ_API_KEY (and optional GROQ_MODEL=openai/gpt-oss-120b), SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY

import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const TOOLS = [
  {
    type: 'function',
    function: {
      name: 'highlight_mesh',
      description: 'Focus and highlight an anatomical structure or pathology mesh in the 3D viewport.',
      parameters: {
        type: 'object',
        properties: {
          case_slug: { type: 'string', enum: ['brain', 'heart', 'knee'] },
          mesh_name: { type: 'string' },
          slice_index: { type: 'number' },
        },
        required: ['mesh_name'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'jump_to_mri_slice',
      description: 'Jump the synchronized 2D MRI/CT slice viewer to a specific slice number.',
      parameters: {
        type: 'object',
        properties: { slice_index: { type: 'number' } },
        required: ['slice_index'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'go_to_procedure_step',
      description: 'Advance the surgical procedure walkthrough to step 1, 2, or 3.',
      parameters: {
        type: 'object',
        properties: {
          case_slug: { type: 'string', enum: ['brain', 'heart', 'knee'] },
          step_order: { type: 'number', minimum: 1, maximum: 3 },
        },
        required: ['step_order'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'toggle_xray',
      description: 'Enable or disable translucent X-ray mode in the 3D viewer.',
      parameters: {
        type: 'object',
        properties: { enabled: { type: 'boolean' } },
        required: ['enabled'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'switch_case',
      description: 'Switch the active organ case between brain, heart, and knee.',
      parameters: {
        type: 'object',
        properties: { case_slug: { type: 'string', enum: ['brain', 'heart', 'knee'] } },
        required: ['case_slug'],
      },
    },
  },
];

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { message, caseId, caseSlug, selectedMesh, currentStep } = await req.json();
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const groqKey = Deno.env.get('GROQ_API_KEY');
    const groqModel = Deno.env.get('GROQ_MODEL') || 'openai/gpt-oss-120b';
    const openaiKey = Deno.env.get('OPENAI_API_KEY');

    const supabase = createClient(supabaseUrl, supabaseKey);

    let contextNotes = '';
    if (openaiKey) {
      const embRes = await fetch('https://api.openai.com/v1/embeddings', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${openaiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ model: 'text-embedding-3-small', input: message }),
      });
      const embJson = await embRes.json();
      const queryEmbedding = embJson.data?.[0]?.embedding;

      if (queryEmbedding) {
        const { data: chunks } = await supabase.rpc('match_knowledge_chunks', {
          query_embedding: queryEmbedding,
          target_case_id: caseId ?? null,
          match_count: 5,
        });
        contextNotes = (chunks ?? []).map((c: { content: string }) => c.content).join('\n\n');
      }
    }

    const endpoint = groqKey
      ? 'https://api.groq.com/openai/v1/chat/completions'
      : 'https://api.openai.com/v1/chat/completions';
    const apiKey = groqKey || openaiKey;
    const model = groqKey ? groqModel : 'gpt-4o-mini';

    if (!apiKey) {
      return new Response(
        JSON.stringify({
          reply: 'Configure GROQ_API_KEY (for openai/gpt-oss-120b) or OPENAI_API_KEY in Edge Function secrets.',
          uiAction: null,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const messages: Array<Record<string, unknown>> = [
      {
        role: 'system',
        content:
          `You are the Anatome AI Tutor for medical students. Strictly educational; not for clinical diagnosis.\n` +
          `Active case: ${caseSlug ?? 'brain'}, selectedMesh: ${selectedMesh ?? 'none'}, procedureStep: ${currentStep ?? 1}.\n` +
          (contextNotes ? `Retrieved notes:\n${contextNotes}\n` : '') +
          `Use the provided tools whenever the student asks to locate, highlight, switch, inspect slices, toggle X-ray, or step through surgery.`,
      },
      { role: 'user', content: message },
    ];

    const payload: Record<string, unknown> = {
      model,
      tools: TOOLS,
      tool_choice: 'auto',
      messages,
      temperature: 0.3,
    };
    if (groqKey) {
      payload.reasoning_effort = 'medium';
    }

    const llmRes = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const llmJson = await llmRes.json();
    const choice = llmJson.choices?.[0]?.message;
    const toolCall = choice?.tool_calls?.[0];
    let uiAction = null;
    let reply = choice?.content?.trim() || '';

    if (toolCall) {
      const args = JSON.parse(toolCall.function.arguments || '{}');
      uiAction = { type: toolCall.function.name, ...args };

      if (!reply) {
        const followRes = await fetch(endpoint, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model,
            messages: [
              ...messages,
              choice,
              {
                role: 'tool',
                tool_call_id: toolCall.id,
                content: JSON.stringify({ executed: true, uiAction }),
              },
            ],
            temperature: 0.3,
          }),
        });
        const followJson = await followRes.json();
        reply = followJson.choices?.[0]?.message?.content?.trim() || '';
      }
    }

    return new Response(
      JSON.stringify({
        reply: reply || 'I updated the 3D view and synchronized imaging panel to highlight the requested structure.',
        uiAction,
        provider: groqKey ? 'groq' : 'openai',
        model,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
