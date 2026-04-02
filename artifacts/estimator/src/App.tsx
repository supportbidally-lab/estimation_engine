import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Home from "@/pages/Home";
import Learn from "@/pages/Learn";
import Account from "@/pages/Account";
import Takeoff from "@/pages/Takeoff";
import ScopeOfWork from "@/pages/ScopeOfWork";
import RfiLog from "@/pages/RfiLog";
import ProjectReport from "@/pages/ProjectReport";
import BidCreator from "@/pages/BidCreator";
import ServicePage from "@/pages/ServicePage";
import ProjectDetail from "@/pages/ProjectDetail";
import CompanySetup from "@/pages/CompanySetup";
import CustomParameters from "@/pages/CustomParameters";
import Pricing from "@/pages/Pricing";
import PricingScenarios from "@/pages/PricingScenarios";
import FlowTemplates from "@/pages/FlowTemplates";
import PricingDatabases from "@/pages/PricingDatabases";
import BidTemplates from "@/pages/BidTemplates";
import ServiceTemplates from "@/pages/ServiceTemplates";
import CompanyBranding from "@/pages/CompanyBranding";
import Verification from "@/pages/Verification";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: false,
    },
  },
});

function Router() {
  return (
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
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
