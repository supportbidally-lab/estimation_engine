import { Button, Card, CardContent } from "@/components/ui";
import { Building2, ArrowRight, Globe, MapPin, Phone, Mail, Users, TrendingUp, Calendar } from "lucide-react";

interface StepCompanyProps {
  data: Record<string, any>;
  onChange: (data: Record<string, any>) => void;
  onNext: () => void;
}

const employeeCounts = ["1-5", "6-15", "16-30", "31-50", "51-100", "100+"];
const revenueRanges = [
  "Under $500K",
  "$500K - $1M",
  "$1M - $3M",
  "$3M - $5M",
  "$5M - $10M",
  "$10M - $25M",
  "$25M+",
];

export function StepCompany({ data, onChange, onNext }: StepCompanyProps) {
  const update = (field: string, value: any) => onChange({ ...data, [field]: value });

  const isValid = data.companyName && data.yearsInBusiness !== undefined && data.employeeCount;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-display font-bold text-primary flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-secondary/10 flex items-center justify-center">
            <Building2 className="w-5 h-5 text-secondary" />
          </div>
          Tell Us About Your Company
        </h2>
        <p className="text-muted-foreground mt-2">
          This helps us tailor the platform to your experience level and business needs.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        <div className="md:col-span-2">
          <label className="text-sm font-medium text-primary block mb-1.5">
            Company Name <span className="text-red-400">*</span>
          </label>
          <div className="relative">
            <Building2 className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              value={data.companyName || ""}
              onChange={e => update("companyName", e.target.value)}
              placeholder="e.g. A2Z Millwork Design LLC"
              className="w-full pl-10 pr-4 py-2.5 border border-border rounded-lg focus:ring-2 focus:ring-secondary/30 focus:border-secondary outline-none bg-white"
            />
          </div>
        </div>

        <div>
          <label className="text-sm font-medium text-primary block mb-1.5">
            Website
          </label>
          <div className="relative">
            <Globe className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
            <input
              type="url"
              value={data.companyWebsite || ""}
              onChange={e => update("companyWebsite", e.target.value)}
              placeholder="https://www.yourcompany.com"
              className="w-full pl-10 pr-4 py-2.5 border border-border rounded-lg focus:ring-2 focus:ring-secondary/30 focus:border-secondary outline-none bg-white"
            />
          </div>
        </div>

        <div>
          <label className="text-sm font-medium text-primary block mb-1.5">
            Years in Business <span className="text-red-400">*</span>
          </label>
          <div className="relative">
            <Calendar className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
            <input
              type="number"
              min="0"
              max="200"
              value={data.yearsInBusiness ?? ""}
              onChange={e => update("yearsInBusiness", parseInt(e.target.value) || 0)}
              placeholder="e.g. 12"
              className="w-full pl-10 pr-4 py-2.5 border border-border rounded-lg focus:ring-2 focus:ring-secondary/30 focus:border-secondary outline-none bg-white"
            />
          </div>
        </div>

        <div>
          <label className="text-sm font-medium text-primary block mb-1.5">
            Contact Phone
          </label>
          <div className="relative">
            <Phone className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
            <input
              type="tel"
              value={data.contactPhone || ""}
              onChange={e => update("contactPhone", e.target.value)}
              placeholder="(512) 547-6984"
              className="w-full pl-10 pr-4 py-2.5 border border-border rounded-lg focus:ring-2 focus:ring-secondary/30 focus:border-secondary outline-none bg-white"
            />
          </div>
        </div>

        <div>
          <label className="text-sm font-medium text-primary block mb-1.5">
            Contact Email
          </label>
          <div className="relative">
            <Mail className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
            <input
              type="email"
              value={data.contactEmail || ""}
              onChange={e => update("contactEmail", e.target.value)}
              placeholder="info@yourcompany.com"
              className="w-full pl-10 pr-4 py-2.5 border border-border rounded-lg focus:ring-2 focus:ring-secondary/30 focus:border-secondary outline-none bg-white"
            />
          </div>
        </div>

        <div>
          <label className="text-sm font-medium text-primary block mb-1.5">
            Number of Employees <span className="text-red-400">*</span>
          </label>
          <div className="flex flex-wrap gap-2">
            {employeeCounts.map(count => (
              <button
                key={count}
                onClick={() => update("employeeCount", count)}
                className={`px-3 py-1.5 rounded-lg border text-sm font-medium transition-all ${
                  data.employeeCount === count
                    ? "bg-secondary text-white border-secondary"
                    : "bg-white text-primary border-border hover:border-secondary/40"
                }`}
              >
                <Users className="w-3 h-3 inline mr-1.5" />{count}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-sm font-medium text-primary block mb-1.5">
            Annual Revenue Range
          </label>
          <div className="flex flex-wrap gap-2">
            {revenueRanges.map(range => (
              <button
                key={range}
                onClick={() => update("annualRevenue", range)}
                className={`px-3 py-1.5 rounded-lg border text-sm font-medium transition-all ${
                  data.annualRevenue === range
                    ? "bg-secondary text-white border-secondary"
                    : "bg-white text-primary border-border hover:border-secondary/40"
                }`}
              >
                {range}
              </button>
            ))}
          </div>
        </div>

        <div className="md:col-span-2">
          <label className="text-sm font-medium text-primary block mb-1.5">
            Company Address
          </label>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="md:col-span-2 relative">
              <MapPin className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                value={data.companyAddress || ""}
                onChange={e => update("companyAddress", e.target.value)}
                placeholder="Street address"
                className="w-full pl-10 pr-4 py-2.5 border border-border rounded-lg focus:ring-2 focus:ring-secondary/30 focus:border-secondary outline-none bg-white"
              />
            </div>
            <input
              type="text"
              value={data.companyCity || ""}
              onChange={e => update("companyCity", e.target.value)}
              placeholder="City"
              className="w-full px-4 py-2.5 border border-border rounded-lg focus:ring-2 focus:ring-secondary/30 focus:border-secondary outline-none bg-white"
            />
            <div className="flex gap-3">
              <input
                type="text"
                value={data.companyState || ""}
                onChange={e => update("companyState", e.target.value)}
                placeholder="State"
                className="w-20 px-3 py-2.5 border border-border rounded-lg focus:ring-2 focus:ring-secondary/30 focus:border-secondary outline-none bg-white"
              />
              <input
                type="text"
                value={data.companyZip || ""}
                onChange={e => update("companyZip", e.target.value)}
                placeholder="ZIP"
                className="flex-1 px-3 py-2.5 border border-border rounded-lg focus:ring-2 focus:ring-secondary/30 focus:border-secondary outline-none bg-white"
              />
            </div>
          </div>
        </div>
      </div>

      {data.yearsInBusiness !== undefined && data.yearsInBusiness !== "" && (
        <Card className={`border-l-4 ${data.yearsInBusiness >= 5 ? "border-l-emerald-500 bg-emerald-50/50" : "border-l-amber-500 bg-amber-50/50"}`}>
          <CardContent className="p-4 flex items-center gap-3">
            <TrendingUp className={`w-5 h-5 ${data.yearsInBusiness >= 5 ? "text-emerald-600" : "text-amber-600"}`} />
            <div>
              <div className="font-semibold text-sm text-primary">
                {data.yearsInBusiness >= 10
                  ? "Established Business"
                  : data.yearsInBusiness >= 5
                  ? "Growing Business"
                  : data.yearsInBusiness >= 1
                  ? "Emerging Business"
                  : "New to the Industry"}
              </div>
              <div className="text-xs text-muted-foreground">
                {data.yearsInBusiness >= 5
                  ? "We'll configure Bidally AI to leverage your existing workflows and pricing data for maximum accuracy."
                  : "We'll provide guided templates and industry benchmarks to help you build your estimating foundation."}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="flex justify-end pt-4">
        <Button onClick={onNext} disabled={!isValid} variant="secondary" className="gap-2 font-semibold">
          Continue to Specialties <ArrowRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}
