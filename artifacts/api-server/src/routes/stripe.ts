import { Router, type IRouter, type Request, type Response } from 'express';
import { storage } from '../lib/storage';
import { stripeService } from '../lib/stripeService';

const router: IRouter = Router();

router.get('/subscription', async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const user = await storage.getUser(req.user.id);
  if (!user?.stripeSubscriptionId) {
    res.json({ subscription: null });
    return;
  }

  const subscription = await storage.getSubscription(user.stripeSubscriptionId);
  res.json({ subscription });
});

router.post('/checkout', async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const user = await storage.getUser(req.user.id);
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  const { priceId } = req.body;

  let customerId = user.stripeCustomerId;
  if (!customerId) {
    const customer = await stripeService.createCustomer(user.email || '', user.id);
    await storage.updateUserStripeInfo(user.id, { stripeCustomerId: customer.id });
    customerId = customer.id;
  }

  const proto = req.headers['x-forwarded-proto'] || 'https';
  const host = req.headers['x-forwarded-host'] || req.headers['host'] || 'localhost';
  const origin = `${proto}://${host}`;

  const session = await stripeService.createCheckoutSession(
    customerId,
    priceId,
    `${origin}/estimator/account?checkout=success`,
    `${origin}/estimator/pricing?checkout=cancel`,
    user.id
  );

  res.json({ url: session.url });
});

router.post('/sync-subscription', async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const user = await storage.getUser(req.user.id);
  if (!user?.stripeCustomerId) {
    res.json({ subscription: null });
    return;
  }
  const sub = await stripeService.syncUserSubscription(user.id, user.stripeCustomerId);
  res.json({ subscription: sub });
});

router.post('/customer-portal', async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const user = await storage.getUser(req.user.id);
  if (!user?.stripeCustomerId) {
    res.status(400).json({ error: 'No billing account found' });
    return;
  }

  const proto = req.headers['x-forwarded-proto'] || 'https';
  const host = req.headers['x-forwarded-host'] || req.headers['host'] || 'localhost';
  const origin = `${proto}://${host}`;

  const session = await stripeService.createCustomerPortalSession(
    user.stripeCustomerId,
    `${origin}/estimator/account`
  );

  res.json({ url: session.url });
});

router.get('/products', async (_req: Request, res: Response) => {
  const products = await storage.listProducts();
  res.json({ data: products });
});

router.get('/products-with-prices', async (_req: Request, res: Response) => {
  const rows = await storage.listProductsWithPrices();

  const productsMap = new Map();
  for (const row of rows as any[]) {
    if (!productsMap.has(row.product_id)) {
      productsMap.set(row.product_id, {
        id: row.product_id,
        name: row.product_name,
        description: row.product_description,
        active: row.product_active,
        metadata: row.product_metadata,
        prices: []
      });
    }
    if (row.price_id) {
      productsMap.get(row.product_id).prices.push({
        id: row.price_id,
        unit_amount: row.unit_amount,
        currency: row.currency,
        recurring: row.recurring,
        active: row.price_active,
        metadata: row.price_metadata,
      });
    }
  }

  res.json({ data: Array.from(productsMap.values()) });
});

router.get('/projects', async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const projects = await storage.getUserProjects(req.user.id);
  res.json({ data: projects });
});

export default router;
