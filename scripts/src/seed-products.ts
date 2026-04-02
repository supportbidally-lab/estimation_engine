import { getUncachableStripeClient } from './stripeClient';

async function createProducts() {
  try {
    const stripe = await getUncachableStripeClient();
    console.log('Creating Bidally AI products and prices in Stripe...\n');

    const existingFT = await stripe.products.search({ query: "name:'Fast Track' AND active:'true'" });
    const existingElite = await stripe.products.search({ query: "name:'Elite Club' AND active:'true'" });

    if (existingFT.data.length > 0 && existingElite.data.length > 0) {
      console.log('All products already exist. Skipping creation.');
      console.log(`Fast Track: ${existingFT.data[0].id}`);
      console.log(`Elite Club: ${existingElite.data[0].id}`);
      return;
    }

    if (existingFT.data.length === 0) {
      const ftProduct = await stripe.products.create({
        name: 'Fast Track',
        description: 'Priority AI processing, 60 bids/month, all 6 reports, email delivery',
        metadata: {
          tier: 'fast_track',
          order: '2',
          priority: '50',
          monthlyCredits: '60',
          annualCredits: '720',
          features: 'Priority AI processing,60 bids/month,All 6 AI reports,PDF + Excel downloads,Email delivery,Project history,Priority support',
        },
      });
      console.log(`Created product: ${ftProduct.name} (${ftProduct.id})`);

      const ftPerBid = await stripe.prices.create({
        product: ftProduct.id,
        unit_amount: 999,
        currency: 'usd',
        metadata: { label: 'Per Bid', type: 'one_time' },
      });
      console.log(`  Per-bid price: $9.99 (${ftPerBid.id})`);

      const ftMonthly = await stripe.prices.create({
        product: ftProduct.id,
        unit_amount: 49900,
        currency: 'usd',
        recurring: { interval: 'month' },
        metadata: { label: 'Monthly', credits: '60' },
      });
      console.log(`  Monthly price: $499/month — 60 bids (${ftMonthly.id})`);

      const ftAnnual = await stripe.prices.create({
        product: ftProduct.id,
        unit_amount: 499000,
        currency: 'usd',
        recurring: { interval: 'year' },
        metadata: { label: 'Annual', credits: '720' },
      });
      console.log(`  Annual price: $4,990/year — 720 bids (${ftAnnual.id})`);
    }

    if (existingElite.data.length === 0) {
      const eliteProduct = await stripe.products.create({
        name: 'Elite Club',
        description: 'VIP queue, 120 bids/month, custom branding, API access, dedicated support',
        metadata: {
          tier: 'elite',
          order: '3',
          priority: '10',
          monthlyCredits: '120',
          annualCredits: '1440',
          features: 'VIP priority queue,120 bids/month,All 6 AI reports,Custom company branding,API access,Dedicated account manager,White-label reports,Priority phone support',
        },
      });
      console.log(`Created product: ${eliteProduct.name} (${eliteProduct.id})`);

      const elitePerBid = await stripe.prices.create({
        product: eliteProduct.id,
        unit_amount: 1799,
        currency: 'usd',
        metadata: { label: 'Per Bid', type: 'one_time' },
      });
      console.log(`  Per-bid price: $17.99 (${elitePerBid.id})`);

      const eliteMonthly = await stripe.prices.create({
        product: eliteProduct.id,
        unit_amount: 99900,
        currency: 'usd',
        recurring: { interval: 'month' },
        metadata: { label: 'Monthly', credits: '120' },
      });
      console.log(`  Monthly price: $999/month — 120 bids (${eliteMonthly.id})`);

      const eliteAnnual = await stripe.prices.create({
        product: eliteProduct.id,
        unit_amount: 999000,
        currency: 'usd',
        recurring: { interval: 'year' },
        metadata: { label: 'Annual', credits: '1440' },
      });
      console.log(`  Annual price: $9,990/year — 1,440 bids (${eliteAnnual.id})`);
    }

    console.log('\n✓ Bidally AI products and prices created successfully!');
    console.log('Webhooks will sync this data to your database automatically.');
    console.log('\nTier summary:');
    console.log('  Community Queue — Free (3 bids/week, no Stripe product needed)');
    console.log('  Fast Track     — $9.99/bid | $499/mo (60) | $4,990/yr (720)');
    console.log('  Elite Club     — $17.99/bid | $999/mo (120) | $9,990/yr (1,440)');
  } catch (error: any) {
    console.error('Error creating products:', error.message);
    process.exit(1);
  }
}

createProducts();
