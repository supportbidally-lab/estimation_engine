import { z } from "zod";

export class DeliverableValidationError extends Error {
  status = 400 as const;
  details: { path: string; message: string }[];
  constructor(message: string, details: { path: string; message: string }[]) {
    super(message);
    this.name = "DeliverableValidationError";
    this.details = details;
  }
}

const ScopeShape = z.object({
  totalItems: z.union([z.number(), z.string()]).optional(),
  totalBaseHours: z.union([z.number(), z.string()]).optional(),
}).passthrough();

const ProjectInfoShape = z.object({
  projectName: z.string().min(1, "projectName is required"),
}).passthrough();

const ParamsShape = z.object({
  detailMult: z.union([z.number(), z.string()]).optional(),
  awiMult: z.union([z.number(), z.string()]).optional(),
  schedMult: z.union([z.number(), z.string()]).optional(),
}).passthrough();

const EstimateShape = z.object({
  priceLow: z.number(),
  priceHigh: z.number(),
}).passthrough();

const EstimateDeliverableInput = z.object({
  scope: ScopeShape,
  projectInfo: ProjectInfoShape,
  params: ParamsShape,
  estimate: EstimateShape,
});

export function validateEstimateDeliverableInput(input: {
  scope: unknown;
  projectInfo: unknown;
  params: unknown;
  estimate: unknown;
}): void {
  const parsed = EstimateDeliverableInput.safeParse(input);
  if (!parsed.success) {
    const details = parsed.error.issues.map((i) => ({
      path: i.path.join(".") || "(root)",
      message: i.message,
    }));
    const summary = details.map((d) => `${d.path}: ${d.message}`).join("; ");
    throw new DeliverableValidationError(
      `Cannot generate estimate deliverable — ${summary}`,
      details,
    );
  }
}

const TakeoffItemShape = z.object({
  description: z.string().optional(),
  category: z.string().optional(),
  qty: z.union([z.number(), z.string()]).optional(),
  unit: z.string().optional(),
}).passthrough();

const TakeoffProjectInfoShape = z.object({
  project_name: z.string().optional(),
}).passthrough();

const TakeoffMetaShape = z.object({
  project_name: z.string().optional(),
}).passthrough();

const TakeoffDeliverableInput = z.object({
  items: z.array(TakeoffItemShape).min(1, "items must not be empty"),
  meta: TakeoffMetaShape.optional().nullable(),
  projectInfo: TakeoffProjectInfoShape.optional().nullable(),
});

export function validateTakeoffDeliverableInput(input: {
  items: unknown;
  meta?: unknown;
  projectInfo?: unknown;
}): void {
  const parsed = TakeoffDeliverableInput.safeParse(input);
  if (!parsed.success) {
    const details = parsed.error.issues.map((i) => ({
      path: i.path.join(".") || "(root)",
      message: i.message,
    }));
    const summary = details.map((d) => `${d.path}: ${d.message}`).join("; ");
    throw new DeliverableValidationError(
      `Cannot generate takeoff deliverable — ${summary}`,
      details,
    );
  }
}
