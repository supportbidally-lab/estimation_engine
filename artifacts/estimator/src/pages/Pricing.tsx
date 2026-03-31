import { useState, useEffect } from "react";
import { useAuth } from "@workspace/replit-auth-web";
import { Header } from "@/components/layout/Header";
import { Button, Card, CardContent } from "@/components/ui";
import { Check, Loader2, Sparkles } from "lucide-react";

interface Price {
  id: string;
  unit_amount: number;
  currency: string;
  recurring: { interval: string } | null;
  active: boolean;
}

interface Product {
  id: string;
  name: string;
  description: string;
  active: boolean;
  metadata: Record<string, string> | null;
  prices: Price[];
}

export default function Pricing() {
  const { isAuthenticated, login } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [billingInterval, setBillingInterval] = useState<"month" | "year">("month");
  const [checkoutLoading, setCheckoutLoading] = useState<string | null>(null);

  useEffect(() => {
    const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, "");
    fetch(`${baseUrl}/api/products-with-prices`)
      .then(r => r.json())
      .then(data => {
        const sorted = (data.data || []).sort(
          (a: Product, b: Product) =>
            Number(a.metadata?.order || 99) - Number(b.metadata?.order || 99)
        );
        setProducts(sorted);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleCheckout = async (priceId: string) => {
    if (!isAuthenticated) {
      login();
      return;
    }
    setCheckoutLoading(priceId);
    try {
      const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, "");
      const res = await fetch(`${baseUrl}/api/checkout`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ priceId }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      }
    } catch {
    } finally {
      setCheckoutLoading(null);
    }
  };

  const tierStyles: Record<string, { border: string; badge: string; cta: string }> = {
    free: {
      border: "border-border",
      badge: "bg-gray-100 text-gray-600",
      cta: "outline",
    },
    pro: {
      border: "border-secondary shadow-lg shadow-secondary/10",
      badge: "bg-secondary/10 text-secondary",
      cta: "secondary",
    },
    enterprise: {
      border: "border-primary",
      badge: "bg-primary/10 text-primary",
      cta: "default",
    },
  };

  return (
    <div className="min-h-screen bg-cream">
      <Header />
      <div className="container mx-auto px-4 py-16 max-w-5xl">
        <div className="text-center space-y-4 mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/10 border border-secondary/20 text-xs font-mono text-secondary tracking-wider uppercase">
            <Sparkles className="w-3 h-3" /> Pricing Plans
          </div>
          <h1 className="text-4xl md:text-5xl font-display font-bold text-primary">
            Choose Your Plan
          </h1>
          <p className="text-muted-foreground text-lg max-w-xl mx-auto">
            From single estimates to enterprise-scale workflows — pick the plan that fits your operation.
          </p>

          <div className="flex items-center justify-center gap-3 pt-4">
            <button
              onClick={() => setBillingInterval("month")}
              className={`px-4 py-2 rounded-full text-sm font-semibold transition-all ${
                billingInterval === "month"
                  ? "bg-primary text-white"
                  : "text-muted-foreground hover:text-primary"
              }`}
            >
              Monthly
            </button>
            <button
              onClick={() => setBillingInterval("year")}
              className={`px-4 py-2 rounded-full text-sm font-semibold transition-all ${
                billingInterval === "year"
                  ? "bg-primary text-white"
                  : "text-muted-foreground hover:text-primary"
              }`}
            >
              Annual <span className="text-green-600 text-xs ml-1">Save ~17%</span>
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : (
          <div className="grid md:grid-cols-3 gap-6">
            {products.map(product => {
              const tier = product.metadata?.tier || "free";
              const style = tierStyles[tier] || tierStyles.free;
              const price = product.prices.find(
                p => p.recurring?.interval === billingInterval
              ) || product.prices[0];
              const features = (product.metadata?.features || "").split(",").filter(Boolean);
              const amount = price ? price.unit_amount / 100 : 0;
              const isPro = tier === "pro";

              return (
                <Card key={product.id} className={`relative ${style.border} ${isPro ? "scale-[1.02]" : ""}`}>
                  {isPro && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                      <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest gold-gradient text-primary shadow-md">
                        Most Popular
                      </span>
                    </div>
                  )}
                  <CardContent className="p-6 space-y-5">
                    <div>
                      <span className={`text-xs font-mono uppercase tracking-wider px-2 py-0.5 rounded-full ${style.badge}`}>
                        {product.name}
                      </span>
                      <p className="text-sm text-muted-foreground mt-2">{product.description}</p>
                    </div>

                    <div>
                      <span className="text-4xl font-display font-bold text-primary">
                        ${amount}
                      </span>
                      {price?.recurring && (
                        <span className="text-muted-foreground text-sm">
                          /{price.recurring.interval === "year" ? "yr" : "mo"}
                        </span>
                      )}
                    </div>

                    {features.length > 0 && (
                      <ul className="space-y-2">
                        {features.map((f, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                            <Check className="w-4 h-4 text-secondary mt-0.5 shrink-0" />
                            {f.trim()}
                          </li>
                        ))}
                      </ul>
                    )}

                    {tier !== "free" && price && (
                      <Button
                        onClick={() => handleCheckout(price.id)}
                        disabled={checkoutLoading === price.id}
                        variant={style.cta as any}
                        className="w-full"
                      >
                        {checkoutLoading === price.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : tier === "enterprise" ? (
                          "Contact Sales"
                        ) : (
                          "Get Started"
                        )}
                      </Button>
                    )}

                    {tier === "free" && (
                      <Button variant="outline" className="w-full" disabled>
                        Current Plan
                      </Button>
                    )}
                  </CardContent>
                </Card>
              );
            })}

            {products.length === 0 && (
              <div className="col-span-3 text-center py-12 text-muted-foreground">
                <p>Plans are being set up. Check back soon!</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
