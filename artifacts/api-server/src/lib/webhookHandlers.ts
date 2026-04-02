import { getStripeSync, getUncachableStripeClient } from './stripeClient';
import { addCredits, TIERS, type TierSlug } from '../services/tierService';
import { storage } from './storage';
import { logger } from './logger';

export class WebhookHandlers {
  static async processWebhook(payload: Buffer, signature: string): Promise<void> {
    if (!Buffer.isBuffer(payload)) {
      throw new Error(
        'STRIPE WEBHOOK ERROR: Payload must be a Buffer. ' +
        'Received type: ' + typeof payload + '. ' +
        'This usually means express.json() parsed the body before reaching this handler. ' +
        'FIX: Ensure webhook route is registered BEFORE app.use(express.json()).'
      );
    }

    const sync = await getStripeSync();
    await sync.processWebhook(payload, signature);

    const event = JSON.parse(payload.toString());
    await WebhookHandlers.handleEvent(event);
  }

  static async handleEvent(event: any): Promise<void> {
    const type = event.type;
    logger.info({ eventType: type, eventId: event.id }, "Processing Stripe event");

    switch (type) {
      case 'checkout.session.completed':
        await WebhookHandlers.handleCheckoutCompleted(event.data.object);
        break;
      case 'invoice.paid':
        await WebhookHandlers.handleInvoicePaid(event.data.object);
        break;
      default:
        break;
    }
  }

  static async handleCheckoutCompleted(session: any): Promise<void> {
    const metadata = session.metadata || {};
    const userId = metadata.userId;
    const tier = metadata.tier;
    const plan = metadata.plan;
    const credits = Number(metadata.credits || 0);

    if (!userId || !tier || !credits) {
      logger.warn({ metadata }, "checkout.session.completed missing metadata — skipping credit provisioning");
      return;
    }

    try {
      if (!TIERS[tier as TierSlug]) {
        logger.warn({ tier }, "Unknown tier in checkout metadata");
        return;
      }

      const now = new Date();
      let periodEnd: Date;
      let carryOver = false;
      const billingCycle = metadata.billingCycle || 'one-time';

      if (billingCycle === 'annual') {
        periodEnd = new Date(now);
        periodEnd.setFullYear(periodEnd.getFullYear() + 1);
        carryOver = true;
      } else if (billingCycle === 'monthly') {
        periodEnd = new Date(now);
        periodEnd.setMonth(periodEnd.getMonth() + 1);
      } else {
        periodEnd = new Date(now);
        periodEnd.setFullYear(periodEnd.getFullYear() + 1);
      }

      await addCredits(userId, tier as TierSlug, credits, {
        subscriptionType: plan || 'one-time',
        billingCycle,
        stripeSubscriptionId: session.subscription || undefined,
        periodStart: now,
        periodEnd,
        carryOver,
        stripePaymentId: session.payment_intent || session.id,
        description: `Checkout: ${TIERS[tier as TierSlug]?.name || tier} — ${plan || 'single'}`,
      });

      logger.info({ userId, tier, credits, plan }, "Credits provisioned from checkout.session.completed");

      if (session.customer) {
        const updateData: any = { stripeCustomerId: session.customer };
        if (session.subscription) {
          updateData.stripeSubscriptionId = session.subscription;
        }
        await storage.updateUserStripeInfo(userId, updateData);
      }
    } catch (err) {
      logger.error({ err, userId, tier }, "Failed to provision credits from checkout");
    }
  }

  static async handleInvoicePaid(invoice: any): Promise<void> {
    if (!invoice.subscription) return;

    try {
      const stripe = await getUncachableStripeClient();
      const subscription = await stripe.subscriptions.retrieve(invoice.subscription as string);
      const metadata = subscription.metadata || {};
      const userId = metadata.userId;
      const tier = metadata.tier;
      const credits = Number(metadata.credits || 0);

      if (!userId || !tier || !credits) {
        logger.info({ subscriptionId: invoice.subscription }, "invoice.paid: subscription has no provisioning metadata — skipping");
        return;
      }

      if (invoice.billing_reason === 'subscription_create') {
        logger.info({ subscriptionId: invoice.subscription }, "invoice.paid: initial invoice — already handled by checkout.session.completed");
        return;
      }

      if (!TIERS[tier as TierSlug]) return;

      const billingCycle = metadata.billingCycle || 'monthly';
      const now = new Date();
      let periodEnd = new Date(now);
      let carryOver = false;

      if (billingCycle === 'annual') {
        periodEnd.setFullYear(periodEnd.getFullYear() + 1);
        carryOver = true;
      } else {
        periodEnd.setMonth(periodEnd.getMonth() + 1);
      }

      await addCredits(userId, tier as TierSlug, credits, {
        subscriptionType: 'subscription',
        billingCycle,
        stripeSubscriptionId: invoice.subscription,
        periodStart: now,
        periodEnd,
        carryOver,
        stripePaymentId: invoice.payment_intent || invoice.id,
        description: `Renewal: ${TIERS[tier as TierSlug]?.name || tier} — ${billingCycle}`,
      });

      logger.info({ userId, tier, credits }, "Credits provisioned from invoice.paid (renewal)");
    } catch (err) {
      logger.error({ err, invoiceId: invoice.id }, "Failed to provision credits from invoice.paid");
    }
  }
}
