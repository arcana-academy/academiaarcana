import { NextResponse } from "next/server";
import { z } from "zod";
import { readBoundedJsonRequest } from "@/infrastructure/integrations/open-source-ai-request";
import {
  closeAsanaTask,
  createAsanaTask,
  getAsanaTasks,
} from "@/infrastructure/integrations/asana";
import { getAsanaCredentialsContext } from "../_lib";

const requiredText = z.string().trim().min(1).max(500);
const createTaskSchema = z.object({
  name: requiredText, notes: z.string().max(16_000).optional(),
  dueOn: z.string().max(100).optional(), dueAt: z.string().max(100).optional(),
  projectId: z.string().max(500).optional(),
});
const closeTaskSchema = z.object({ taskId: requiredText });

export const dynamic = "force-dynamic";

/** List tasks visible through the connected Asana account. */
export async function GET(request: Request) {
  const { credentials, status } = await getAsanaCredentialsContext();
  if (!credentials) return NextResponse.json({ providerId: "asana", status, tasks: [] }, {
    status: status === "request_failed" ? 502 : 200,
    headers: { "Cache-Control": "private, no-store" },
  });
  const projectId = new URL(request.url).searchParams.get("projectId") ?? undefined;
  try {
    const result = await getAsanaTasks(credentials.accessToken, projectId);
    return NextResponse.json({ tasks: result.output }, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    return NextResponse.json({ providerId: "asana", status: "error", tasks: [] }, { status: 502 });
  }
}

export async function POST(request: Request) {
  const { credentials, status } = await getAsanaCredentialsContext();
  if (!credentials) return NextResponse.json({ providerId: "asana", status }, { status: status === "request_failed" ? 502 : 401, headers: { "Cache-Control": "private, no-store" } });

  const parsed = await readBoundedJsonRequest(request, 32 * 1024);
  if (!parsed.ok) return NextResponse.json({ error: "invalid_request" }, { status: parsed.status });
  const validated = createTaskSchema.safeParse(parsed.value);
  if (!validated.success) return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  const body = validated.data;
  try {
    const result = await createAsanaTask(credentials.accessToken, {
      name: body.name ?? "",
      notes: body.notes,
      dueOn: body.dueOn,
      dueAt: body.dueAt,
      projectId: body.projectId,
    });
    return NextResponse.json({ task: result.output }, { status: 201 });
  } catch {
    return NextResponse.json({ providerId: "asana", status: "error" }, { status: 502 });
  }
}

export async function PATCH(request: Request) {
  const { credentials, status } = await getAsanaCredentialsContext();
  if (!credentials) return NextResponse.json({ providerId: "asana", status }, { status: status === "request_failed" ? 502 : 401, headers: { "Cache-Control": "private, no-store" } });

  const parsed = await readBoundedJsonRequest(request, 32 * 1024);
  if (!parsed.ok) return NextResponse.json({ error: "invalid_request" }, { status: parsed.status });
  const validated = closeTaskSchema.safeParse(parsed.value);
  if (!validated.success) return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  const body = validated.data;
  try {
    const result = await closeAsanaTask(credentials.accessToken, body.taskId ?? "");
    return NextResponse.json({ task: result.output });
  } catch {
    return NextResponse.json({ providerId: "asana", status: "error" }, { status: 502 });
  }
}
