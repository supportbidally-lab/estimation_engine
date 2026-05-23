import { lazy, Suspense } from "react";
import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HelmetProvider } from "react-helmet-async";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { GlobalStructuredData } from "@/components/seo/StructuredData";
import Home from "@/pages/Home";
import NotFound from "@/pages/not-found";

const Learn = lazy(() => import("@/pages/Learn"));
const Account = lazy(() => import("@/pages/Account"));
const Takeoff = lazy(() => import("@/pages/Takeoff"));
const ScopeOfWork = lazy(() => import("@/pages/ScopeOfWork"));
const RfiLog = lazy(() => import("@/pages/RfiLog"));
const ProjectReport = lazy(() => import("@/pages/ProjectReport"));
const BidCreator = lazy(() => import("@/pages/BidCreator"));
const ServicePage = lazy(() => import("@/pages/ServicePage"));
const ProjectDetail = lazy(() => import("@/pages/ProjectDetail"));
const CompanySetup = lazy(() => import("@/pages/CompanySetup"));
const CustomParameters = lazy(() => import("@/pages/CustomParameters"));
const Pricing = lazy(() => import("@/pages/Pricing"));
const PricingScenarios = lazy(() => import("@/pages/PricingScenarios"));
const FlowTemplates = lazy(() => import("@/pages/FlowTemplates"));
const PricingDatabases = lazy(() => import("@/pages/PricingDatabases"));
const BidTemplates = lazy(() => import("@/pages/BidTemplates"));
const ServiceTemplates = lazy(() => import("@/pages/ServiceTemplates"));
const CompanyBranding = lazy(() => import("@/pages/CompanyBranding"));
const Verification = lazy(() => import("@/pages/Verification"));
const Offers = lazy(() => import("@/pages/Offers"));
const Team = lazy(() => import("@/pages/Team"));
const Meeting = lazy(() => import("@/pages/Meeting"));
const ApiDocs = lazy(() => import("@/pages/ApiDocs"));
const MillworkEstimator = lazy(() => import("@/pages/BeAnEstimator"));
const Outsource = lazy(() => import("@/pages/Outsource"));
const ScopeBuilder = lazy(() => import("@/pages/ScopeBuilder"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: false,
    },
  },
});

function LazyFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="w-8 h-8 border-2 border-secondary border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

function Router() {
  return (
    <Suspense fallback={<LazyFallback />}>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/learn" component={Learn} />
        <Route path="/account" component={Account} />
        <Route path="/takeoff" component={Takeoff} />
        <Route path="/scope-of-work">{() => <ScopeOfWork />}</Route>
        <Route path="/rfi-log">{() => <RfiLog />}</Route>
        <Route path="/project-report">{() => <ProjectReport />}</Route>
        <Route path="/bid-creator">{() => <BidCreator />}</Route>
        <Route path="/estimation">{() => <ServicePage serviceType="estimation" />}</Route>
        <Route path="/risk-analysis">{() => <ServicePage serviceType="risk-analysis" />}</Route>
        <Route path="/project/:id">{(params) => <ProjectDetail projectId={params.id} />}</Route>
        <Route path="/pricing" component={Pricing} />
        <Route path="/setup" component={CompanySetup} />
        <Route path="/custom-parameters" component={CustomParameters} />
        <Route path="/scenarios" component={PricingScenarios} />
        <Route path="/flows" component={FlowTemplates} />
        <Route path="/pricing-db" component={PricingDatabases} />
        <Route path="/bid-templates" component={BidTemplates} />
        <Route path="/service-templates" component={ServiceTemplates} />
        <Route path="/branding" component={CompanyBranding} />
        <Route path="/verify" component={Verification} />
        <Route path="/offers" component={Offers} />
        <Route path="/team" component={Team} />
        <Route path="/meeting" component={Meeting} />
        <Route path="/api-docs" component={ApiDocs} />
        <Route path="/outsource" component={Outsource} />
        <Route path="/millwork-estimator" component={MillworkEstimator} />
        <Route path="/estimate" component={ScopeBuilder} />
        <Route path="/estimate/:projectId">{(params) => <ScopeBuilder key={params.projectId} />}</Route>
        <Route component={NotFound} />
      </Switch>
    </Suspense>
  );
}

function App() {
  return (
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <GlobalStructuredData />
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </HelmetProvider>
  );
}

export default App;
