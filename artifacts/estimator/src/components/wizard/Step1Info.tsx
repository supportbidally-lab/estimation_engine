import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button, Input, Label, Card, CardContent } from "@/components/ui";
import { ArrowRight, User, Building2, Mail, Phone, Briefcase, FolderOpen } from "lucide-react";
import type { ProjectInfo } from "@workspace/api-client-react";

const infoSchema = z.object({
  firstName: z.string().min(2, "First name is required"),
  lastName: z.string().min(2, "Last name is required"),
  email: z.string().email("Valid email is required"),
  phone: z.string().optional(),
  company: z.string().min(2, "Company is required"),
  role: z.string().optional(),
  projectName: z.string().optional(),
  userPrompt: z.string().optional(),
});

type InfoFormValues = z.infer<typeof infoSchema>;

interface Step1InfoProps {
  initialData: ProjectInfo | null;
  onNext: (data: ProjectInfo) => void;
}

export function Step1Info({ initialData, onNext }: Step1InfoProps) {
  const { register, handleSubmit, formState: { errors } } = useForm<InfoFormValues>({
    resolver: zodResolver(infoSchema),
    defaultValues: initialData || {
      firstName: "", lastName: "", email: "", phone: "", company: "", role: "", projectName: "", userPrompt: ""
    }
  });

  const onSubmit = (data: InfoFormValues) => {
    onNext(data as ProjectInfo);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 animate-fade-up">
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/10 border border-secondary/20 text-xs font-mono text-gold-dim tracking-wider uppercase">
          Step 1 of 5
        </div>
        <h2 className="text-3xl md:text-4xl font-display font-bold text-primary">Tell Us About Your Project</h2>
        <p className="text-muted-foreground text-lg max-w-lg mx-auto">We'll email your Scope PDF, Excel workbook, and formal estimate to this address.</p>
      </div>

      <Card className="border-border/60 shadow-lg shadow-primary/[0.03] overflow-hidden">
        <div className="h-1 w-full gold-gradient" />
        <CardContent className="p-8 pt-8">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="firstName" className="flex items-center gap-2 text-sm font-semibold text-primary">
                  <User className="w-3.5 h-3.5 text-secondary" />
                  First Name <span className="text-secondary">*</span>
                </Label>
                <Input id="firstName" placeholder="John" {...register("firstName")} className={errors.firstName ? "border-destructive focus-visible:ring-destructive" : ""} />
                {errors.firstName && <p className="text-destructive text-xs">{errors.firstName.message}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName" className="flex items-center gap-2 text-sm font-semibold text-primary">
                  <User className="w-3.5 h-3.5 text-secondary" />
                  Last Name <span className="text-secondary">*</span>
                </Label>
                <Input id="lastName" placeholder="Smith" {...register("lastName")} className={errors.lastName ? "border-destructive focus-visible:ring-destructive" : ""} />
                {errors.lastName && <p className="text-destructive text-xs">{errors.lastName.message}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="email" className="flex items-center gap-2 text-sm font-semibold text-primary">
                  <Mail className="w-3.5 h-3.5 text-secondary" />
                  Email Address <span className="text-secondary">*</span>
                </Label>
                <Input id="email" type="email" placeholder="john@company.com" {...register("email")} className={errors.email ? "border-destructive focus-visible:ring-destructive" : ""} />
                {errors.email && <p className="text-destructive text-xs">{errors.email.message}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone" className="flex items-center gap-2 text-sm font-semibold text-primary">
                  <Phone className="w-3.5 h-3.5 text-secondary" />
                  Phone
                </Label>
                <Input id="phone" type="tel" placeholder="+1 (000) 000-0000" {...register("phone")} />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="company" className="flex items-center gap-2 text-sm font-semibold text-primary">
                  <Building2 className="w-3.5 h-3.5 text-secondary" />
                  Company / GC Name <span className="text-secondary">*</span>
                </Label>
                <Input id="company" placeholder="Your company or GC" {...register("company")} className={errors.company ? "border-destructive focus-visible:ring-destructive" : ""} />
                {errors.company && <p className="text-destructive text-xs">{errors.company.message}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="role" className="flex items-center gap-2 text-sm font-semibold text-primary">
                  <Briefcase className="w-3.5 h-3.5 text-secondary" />
                  Your Role
                </Label>
                <select
                  id="role"
                  {...register("role")}
                  className="flex h-11 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring shadow-sm transition-colors"
                >
                  <option value="">Select role...</option>
                  <option value="General Contractor">General Contractor</option>
                  <option value="Millwork Subcontractor">Millwork Subcontractor</option>
                  <option value="Architect / Designer">Architect / Designer</option>
                  <option value="Owner / Developer">Owner / Developer</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            <div className="divider-gold my-2" />

            <div className="space-y-2">
              <Label htmlFor="projectName" className="flex items-center gap-2 text-sm font-semibold text-primary">
                <FolderOpen className="w-3.5 h-3.5 text-secondary" />
                Project Name
              </Label>
              <Input id="projectName" placeholder="e.g. BASIS Leander — School Casework Package" {...register("projectName")} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="userPrompt" className="flex items-center gap-2 text-sm font-semibold text-primary">
                AI Prompt — Custom Instructions
              </Label>
              <textarea
                id="userPrompt"
                {...register("userPrompt")}
                rows={3}
                className="flex w-full rounded-lg border border-border bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring shadow-sm transition-colors resize-none"
                placeholder="Give the AI specific instructions: e.g. 'Focus only on kitchen and bathroom cabinetry', 'Use walnut as default species', 'Flag any items missing material specs'..."
              />
              <p className="text-xs text-muted-foreground">Optional — guide the AI to focus on specific areas, materials, or conditions</p>
            </div>

            <div className="flex justify-end pt-4">
              <Button type="submit" size="lg" variant="secondary" className="group px-8 font-semibold shadow-md shadow-secondary/20 hover:shadow-lg hover:shadow-secondary/30 transition-all">
                Continue to Upload
                <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
