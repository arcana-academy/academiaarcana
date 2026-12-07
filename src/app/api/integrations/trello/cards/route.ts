import { NextResponse } from "next/server";
import { z } from "zod";
import { readBoundedJsonRequest } from "@/infrastructure/integrations/open-source-ai-request";

import {
  createTrelloCard,
  searchTrello,
  updateTrelloCard,
} from "@/infrastructure/integrations/trello";
import { getTrelloCredentialsContext } from "../_lib";

const shortText = z.string().trim().min(1).max(500);
const optionalText = z.string().max(16_000).optional();
const createSchema = z.object({
  listId: shortText, name: shortText, description: optionalText,
  due: z.string().max(100).nullable().optional(),
});
const updateSchema = z
  .object({
    cardId: shortText,
    name: shortText.optional(),
    description: optionalText,
    due: z.string().max(100).nullable().optional(),
    listId: shortText.optional(),
    closed: z.boolean().optional(),
  })
  .refine(
    (data) =>
      data.name !== undefined ||
      data.description !== undefined ||
      data.due !== undefined ||
      data.listId !== undefined ||
      data.closed !== undefined,
    { message: "Informe ao menos um campo para atualizar." },
  );

export const dynamic = "force-dynamic";

const readStatus: Record<string, number> = {
  request_failed: 502,
  reauthorization_required: 401,
};

/** Search cards accessible through the connected Trello account. */
export async function GET(request: Request) {
  const { credentials, status } = await getTrelloCredentialsContext();
  if (!credentials) {
    return NextResponse.json(
      { status },
      { status: readStatus[status] ?? 200, headers: { "Cache-Control": "private, no-store" } },
    );
  }

  const query = new URL(request.url).searchParams.get("query")?.trim();
  if (!query) return NextResponse.json({ error: "query_required" }, { status: 400 });

  try {
    const result = await searchTrello(credentials.accessToken, query);
    return NextResponse.json(result.output, {
      status: 200,
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    return NextResponse.json({ status: "trello_request_failed" }, { status: 502 });
  }
}

export async function POST(request: Request) {
  const { credentials, status } = await getTrelloCredentialsContext();
  if (!credentials) {
    return NextResponse.json(
      { error: status },
      { status: status === "request_failed" ? 502 : status === "reauthorization_required" ? 401 : 409, headers: { "Cache-Control": "private, no-store" } },
    );
  }

  const parsed = await readBoundedJsonRequest(request, 32 * 1024);
  if (!parsed.ok) return NextResponse.json({ error: "invalid_request" }, { status: parsed.status });
  const result = createSchema.safeParse(parsed.value);
  if (!result.success) return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  const body = result.data;

  try {
    const result = await createTrelloCard(credentials.accessToken, {
      listId: body.listId.trim(),
      name: body.name.trim(),
      description: body.description,
      due: body.due,
    });
    return NextResponse.json(result.output, { status: 201 });
  } catch {
    return NextResponse.json({ error: "trello_request_failed" }, { status: 502 });
  }
}

export async function PATCH(request: Request) {
  const { credentials, status } = await getTrelloCredentialsContext();
  if (!credentials) {
    return NextResponse.json(
      { error: status },
      { status: status === "request_failed" ? 502 : status === "reauthorization_required" ? 401 : 409, headers: { "Cache-Control": "private, no-store" } },
    );
  }

  const parsed = await readBoundedJsonRequest(request, 32 * 1024);
  if (!parsed.ok) return NextResponse.json({ error: "invalid_request" }, { status: parsed.status });
  const result = updateSchema.safeParse(parsed.value);
  if (!result.success) return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  const body = result.data;

  try {
    const result = await updateTrelloCard(credentials.accessToken, body.cardId, body);
    return NextResponse.json(result.output, { status: 200 });
  } catch {
    return NextResponse.json({ error: "trello_request_failed" }, { status: 502 });
  }
}
