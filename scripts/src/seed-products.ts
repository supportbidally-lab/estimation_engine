import { getUncachableStripeClient } from './stripeClient';

async function createProducts() {
  try {
    const stripe = await getUncachableStripeClient();
    console.log('Creating products and prices in Stripe...');

    const existingFree = await stripe.products.search({ query: "name:'Free' AND active:'true'" });
    const existingPro = await stripe.products.search({ query: "name:'Pro Plan' AND active:'true'" });
    const existingEnterprise = await stripe.products.search({ query: "name:'Enterprise' AND active:'true'" });

    if (existingFree.data.length > 0 && existingPro.data.length > 0 && existingEnterprise.data.length > 0) {
      console.log('All products already exist. Skipping creation.');
      return;
    }

    if (existingFree.data.length === 0) {
      const freeProduct = await stripe.products.create({
        name: 'Free',
        description: 'Try the estimator with limited uploads per month',
        metadata: { tier: 'free', order: '1' },
      });
      console.log(`Created product: ${freeProduct.name} (${freeProduct.id})`);

      const freePrice = await stripe.prices.create({
        product: freeProduct.id,
        unit_amount: 0,
        currency: 'usd',
        recurring: { interval: 'month' },
      });
      console.log(`Created free price: $0/month (${freePrice.id})`);
    }

    if (existingPro.data.length === 0) {
      const proProduct = await stripe.products.create({
        name: 'Pro Plan',
        description: 'Unlimited AI estimates, priority support, and full report downloads',
        metadata: {
          tier: 'pro',
          order: '2',
          features: 'Unlimited estimates,Priority AI processing,Full report suite (PDF + Excel),Email delivery,Project history,Priority support',
        },
      });
      console.log(`Created product: ${proProduct.name} (${proProduct.id})`);

      const proMonthly = await stripe.prices.create({
        product: proProduct.id,
        unit_amount: 9900,
        currency: 'usd',
        recurring: { interval: 'month' },
        metadata: { label: 'Monthly' },
      });
      console.log(`Created Pro monthly price: $99/month (${proMonthly.id})`);

      const proAnnual = await stripe.prices.create({
        product: proProduct.id,
        unit_amount: 99000,
        currency: 'usd',
        recurring: { interval: 'year' },
        metadata: { label: 'Annual' },
      });
      console.log(`Created Pro annual price: $990/year (${proAnnual.id})`);
    }

    if (existingEnterprise.data.length === 0) {
      const enterpriseProduct = await stripe.products.create({
        name: 'Enterprise',
        description: 'Custom volume pricing, dedicated account manager, API access',
        metadata: {
          tier: 'enterprise',
          order: '3',
          features: 'Everything in Pro,Custom volume pricing,Dedicated account manager,API access,White-label reports,Custom integrations',
        },
      });
      console.log(`Created product: ${enterpriseProduct.name} (${enterpriseProduct.id})`);

      const enterpriseMonthly = await stripe.prices.create({
        product: enterpriseProduct.id,
        unit_amount: 29900,
        currency: 'usd',
        recurring: { interval: 'month' },
        metadata: { label: 'Monthly' },
      });
      console.log(`Created Enterprise monthly price: $299/month (${enterpriseMonthly.id})`);

      const enterpriseAnnual = await stripe.prices.create({
        product: enterpriseProduct.id,
        unit_amount: 299000,
        currency: 'usd',
        recurring: { interval: 'year' },
        metadata: { label: 'Annual' },
      });
      console.log(`Created Enterprise annual price: $2990/year (${enterpriseAnnual.id})`);
    }

    console.log('✓ Products and prices created successfully!');
    console.log('Webhooks will sync this data to your database automatically.');
  } catch (error: any) {
    console.error('Error creating products:', error.message);
    process.exit(1);
  }
}

createProducts();
