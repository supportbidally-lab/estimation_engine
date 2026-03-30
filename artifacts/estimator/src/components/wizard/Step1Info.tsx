import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button, Input, Label, Card, CardContent } from "@/components/ui";
import { ArrowRight } from "lucide-react";
import type { ProjectInfo } from "@workspace/api-client-react";

const infoSchema = z.object({
  firstName: z.string().min(2, "First name is required"),
  lastName: z.string().min(2, "Last name is required"),
  email: z.string().email("Valid email is required"),
  phone: z.string().optional(),
  company: z.string().min(2, "Company is required"),
  role: z.string().optional(),
  projectName: z.string().optional(),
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
      firstName: "", lastName: "", email: "", phone: "", company: "", role: "", projectName: ""
    }
  });

  const onSubmit = (data: InfoFormValues) => {
    onNext(data as ProjectInfo);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-display font-bold text-primary">Tell Us About Your Project</h2>
        <p className="text-muted-foreground text-lg">We'll email your Scope PDF, Excel workbook, and formal estimate to this address.</p>
      </div>

      <Card>
        <CardContent className="p-8">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="firstName">First Name <span className="text-secondary">*</span></Label>
                <Input id="firstName" placeholder="John" {...register("firstName")} className={errors.firstName ? "border-destructive focus-visible:ring-destructive" : ""} />
                {errors.firstName && <p className="text-destructive text-xs">{errors.firstName.message}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Last Name <span className="text-secondary">*</span></Label>
                <Input id="lastName" placeholder="Smith" {...register("lastName")} className={errors.lastName ? "border-destructive focus-visible:ring-destructive" : ""} />
                {errors.lastName && <p className="text-destructive text-xs">{errors.lastName.message}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="email">Email Address <span className="text-secondary">*</span></Label>
                <Input id="email" type="email" placeholder="john@company.com" {...register("email")} className={errors.email ? "border-destructive focus-visible:ring-destructive" : ""} />
                {errors.email && <p className="text-destructive text-xs">{errors.email.message}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" type="tel" placeholder="+1 (000) 000-0000" {...register("phone")} />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="company">Company / GC Name <span className="text-secondary">*</span></Label>
                <Input id="company" placeholder="Your company or GC" {...register("company")} className={errors.company ? "border-destructive focus-visible:ring-destructive" : ""} />
                {errors.company && <p className="text-destructive text-xs">{errors.company.message}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="role">Your Role</Label>
                <select 
                  id="role" 
                  {...register("role")}
                  className="flex h-11 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring shadow-sm"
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

            <div className="space-y-2 pt-2 border-t border-border">
              <Label htmlFor="projectName">Project Name</Label>
              <Input id="projectName" placeholder="e.g. BASIS Leander — School Casework Package" {...register("projectName")} />
            </div>

            <div className="flex justify-end pt-6">
              <Button type="submit" size="lg" variant="secondary" className="group">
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
