import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';
import express, { Request, Response } from 'express';

type BinanceIntegrationMode = 'binance_pay' | 'binance_account' | 'unconfigured';

interface TrackedOrder {
  orderId: string;
  merchantTradeNo: string;
  methodId: string;
  currency: 'USDT' | 'USDC';
  amountUsd: number;
  receivingAddress: string;
  mode: BinanceIntegrationMode;
  status: 'PENDING' | 'PAID' | 'EXPIRED' | 'FAILED';
  createdAt: number;
  expireTime: number;
  prepayId?: string;
  checkoutUrl?: string;
  qrcodeLink?: string;
  qrContent?: string;
  binanceTxId?: string;
  receivedAmount?: number;
  payerInfo?: string;
  verificationSource?: 'binance_pay_query' | 'binance_pay_webhook' | 'binance_account_api';
  verifiedAt?: number;
}

const ordersById = new Map<string, TrackedOrder>();
const ordersByTradeNo = new Map<string, TrackedOrder>();
const claimedBinanceTxKeys = new Set<string>();

const NETWORK_MAP: Record<string, { coin: 'USDT' | 'USDC'; network: 'BSC' | 'TRX' | 'ETH' | 'MATIC' }> = {
  'usdt-bep20': { coin: 'USDT', network: 'BSC' },
  'usdt-trc20': { coin: 'USDT', network: 'TRX' },
  'usdt-erc20': { coin: 'USDT', network: 'ETH' },
  'usdt-polygon': { coin: 'USDT', network: 'MATIC' },
  'usdc-bep20': { coin: 'USDC', network: 'BSC' },
  'usdc-erc20': { coin: 'USDC', network: 'ETH' },
  'usdc-polygon': { coin: 'USDC', network: 'MATIC' },
};

const VALID_ORDER_ID_RE = /^[a-zA-Z0-9_-]{4,48}$/;

function getBinanceConfig() {
  const payApiKey = (process.env.BINANCE_PAY_API_KEY || '').trim();
  const paySecretKey = (process.env.BINANCE_PAY_SECRET_KEY || '').trim();
  const apiKey = (process.env.BINANCE_API_KEY || '').trim();
  const secretKey = (process.env.BINANCE_SECRET_KEY || '').trim();

  const binancePayConfigured = Boolean(payApiKey && paySecretKey);
  const binanceAccountConfigured = Boolean(apiKey && secretKey);

  const activeMode: BinanceIntegrationMode = binancePayConfigured
    ? 'binance_pay'
    : binanceAccountConfigured
    ? 'binance_account'
    : 'unconfigured';

  return {
    payApiKey,
    paySecretKey,
    apiKey,
    secretKey,
    binancePayConfigured,
    binanceAccountConfigured,
    activeMode,
  };
}

function generateNonce(length = 32): string {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const bytes = crypto.randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
}

async function callBinancePayApi<T = unknown>(
  endpointPath: string,
  payload: Record<string, unknown>,
  payApiKey: string,
  paySecretKey: string
): Promise<{ status: string; code: string; data?: T; errorMessage?: string }> {
  const timestamp = String(Date.now());
  const nonce = generateNonce(32);
  const bodyString = JSON.stringify(payload);
  const signaturePayload = `${timestamp}\n${nonce}\n${bodyString}\n`;
  const signature = crypto
    .createHmac('sha512', paySecretKey)
    .update(signaturePayload)
    .digest('hex')
    .toUpperCase();

  const res = await fetch(`https://bpay.binanceapi.com${endpointPath}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'BinancePay-Timestamp': timestamp,
      'BinancePay-Nonce': nonce,
      'BinancePay-Certificate-SN': payApiKey,
      'BinancePay-Signature': signature,
    },
    body: bodyString,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Binance Pay HTTP ${res.status}: ${text.slice(0, 200)}`);
  }

  return (await res.json()) as { status: string; code: string; data?: T; errorMessage?: string };
}

async function callBinanceSpotApi<T = unknown>(
  endpointPath: string,
  params: Record<string, string | number>,
  apiKey: string,
  secretKey: string
): Promise<T> {
  const query = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    query.set(k, String(v));
  }
  query.set('timestamp', String(Date.now()));
  query.set('recvWindow', '10000');

  const queryString = query.toString();
  const signature = crypto
    .createHmac('sha256', secretKey)
    .update(queryString)
    .digest('hex');

  const url = `https://api.binance.com${endpointPath}?${queryString}&signature=${signature}`;
  const res = await fetch(url, {
    method: 'GET',
    headers: {
      'X-MBX-APIKEY': apiKey,
    },
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Binance Spot API HTTP ${res.status}: ${errText.slice(0, 200)}`);
  }

  return (await res.json()) as T;
}

interface BinancePayTransactionItem {
  orderType?: string;
  transactionId?: string;
  transactionTime?: number;
  amount?: string;
  currency?: string;
  orderId?: string;
  payerInfo?: {
    name?: string;
    binanceId?: string;
  };
}

interface BinanceDepositHistoryItem {
  id?: string;
  amount?: string;
  coin?: string;
  network?: string;
  status?: number;
  address?: string;
  txId?: string;
  insertTime?: number;
}

async function verifyViaBinanceAccountApi(
  order: TrackedOrder,
  apiKey: string,
  secretKey: string,
  submittedTrxId?: string
): Promise<{
  verified: boolean;
  txId?: string;
  receivedAmount?: number;
  payerInfo?: string;
  error?: string;
}> {
  const cleanTrx = submittedTrxId?.trim() || '';
  const windowStart = Math.max(0, order.createdAt - 180_000);

  // 1. Check Binance Pay C2C / Pay incoming transaction history
  try {
    const payRes = await callBinanceSpotApi<{ code?: string; data?: BinancePayTransactionItem[] }>(
      '/sapi/v1/pay/transactions',
      { startTime: windowStart, limit: 50 },
      apiKey,
      secretKey
    );

    const list = Array.isArray(payRes?.data) ? payRes.data : [];
    for (const item of list) {
      const txAmount = Number.parseFloat(item.amount || '0');
      const txTime = Number(item.transactionTime || 0);
      const txCurrency = (item.currency || '').toUpperCase();
      const txIdCandidate = String(item.transactionId || item.orderId || '').trim();
      if (!txIdCandidate || txAmount <= 0) continue;

      const claimKey = `pay:${txIdCandidate}`;
      if (claimedBinanceTxKeys.has(claimKey)) continue;

      const matchesCurrency = txCurrency === order.currency || txCurrency === 'USDT' || txCurrency === 'USDC';
      const matchesAmount = Math.abs(txAmount - order.amountUsd) <= Math.max(0.05, order.amountUsd * 0.01);

      if (cleanTrx) {
        const matchesId =
          txIdCandidate.toLowerCase() === cleanTrx.toLowerCase() ||
          String(item.orderId || '').toLowerCase() === cleanTrx.toLowerCase();
        if (matchesId && matchesCurrency && txAmount >= order.amountUsd * 0.98) {
          claimedBinanceTxKeys.add(claimKey);
          return {
            verified: true,
            txId: txIdCandidate,
            receivedAmount: txAmount,
            payerInfo: item.payerInfo?.name || item.payerInfo?.binanceId || 'Binance Pay',
          };
        }
      } else if (txTime >= order.createdAt - 120_000 && matchesCurrency && matchesAmount) {
        claimedBinanceTxKeys.add(claimKey);
        return {
          verified: true,
          txId: txIdCandidate,
          receivedAmount: txAmount,
          payerInfo: item.payerInfo?.name || item.payerInfo?.binanceId || 'Binance Pay',
        };
      }
    }
  } catch (err) {
    // Continue to check on-chain capital deposit history in case Spot key lacks Pay scope
    console.warn('Binance Pay transactions check skipped:', (err as Error).message);
  }

  // 2. Check Binance Spot On-Chain Deposit History (USDT / USDC BEP-20, TRC-20, ERC-20, Polygon)
  try {
    const deposits = await callBinanceSpotApi<BinanceDepositHistoryItem[]>(
      '/sapi/v1/capital/deposit/hisrec',
      {
        coin: order.currency,
        status: 1, // 1 = Credited / Success
        startTime: windowStart,
        limit: 50,
      },
      apiKey,
      secretKey
    );

    if (Array.isArray(deposits)) {
      const expectedNet = NETWORK_MAP[order.methodId]?.network;
      for (const dep of deposits) {
        if (dep.status !== 1) continue;
        const depAmount = Number.parseFloat(dep.amount || '0');
        const depTime = Number(dep.insertTime || 0);
        const depTxId = String(dep.txId || dep.id || '').trim();
        if (!depTxId || depAmount <= 0) continue;

        const claimKey = `dep:${depTxId}`;
        if (claimedBinanceTxKeys.has(claimKey)) continue;

        const networkOk = !expectedNet || !dep.network || dep.network.toUpperCase() === expectedNet;
        const amountOk = Math.abs(depAmount - order.amountUsd) <= Math.max(0.5, order.amountUsd * 0.015);

        if (cleanTrx) {
          if (depTxId.toLowerCase() === cleanTrx.toLowerCase() && depAmount >= order.amountUsd * 0.98) {
            claimedBinanceTxKeys.add(claimKey);
            return {
              verified: true,
              txId: depTxId,
              receivedAmount: depAmount,
              payerInfo: `${dep.coin || order.currency} (${dep.network || 'Chain'})`,
            };
          }
        } else if (depTime >= order.createdAt - 120_000 && networkOk && amountOk) {
          claimedBinanceTxKeys.add(claimKey);
          return {
            verified: true,
            txId: depTxId,
            receivedAmount: depAmount,
            payerInfo: `${dep.coin || order.currency} (${dep.network || 'Chain'})`,
          };
        }
      }
    }
  } catch (err) {
    return { verified: false, error: (err as Error).message };
  }

  return { verified: false };
}

async function createServer() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    express.json({
      limit: '1mb',
      verify: (req, _res, buf) => {
        (req as Request & { rawBody?: string }).rawBody = buf.toString('utf8');
      },
    })
  );

  // Health & Config Status (never leaks secrets)
  app.get('/api/payments/binance/config-status', (_req: Request, res: Response) => {
    const cfg = getBinanceConfig();
    const appUrl = (process.env.APP_URL || '').trim();
    res.json({
      binancePayConfigured: cfg.binancePayConfigured,
      binanceAccountConfigured: cfg.binanceAccountConfigured,
      activeMode: cfg.activeMode,
      appUrlConfigured: Boolean(appUrl && appUrl !== 'MY_APP_URL'),
    });
  });

  // Fetch live Binance Deposit Address when Binance Account API is configured
  app.get('/api/payments/binance/deposit-address', async (req: Request, res: Response) => {
    const cfg = getBinanceConfig();
    if (!cfg.binanceAccountConfigured) {
      res.json({ configured: false });
      return;
    }

    const coin = String(req.query.coin || 'USDT').toUpperCase();
    const network = String(req.query.network || 'BSC').toUpperCase();

    if (!['USDT', 'USDC'].includes(coin) || !['BSC', 'TRX', 'ETH', 'MATIC'].includes(network)) {
      res.status(400).json({ error: 'Unsupported coin or network.' });
      return;
    }

    try {
      const result = await callBinanceSpotApi<{ address?: string; tag?: string; coin?: string }>(
        '/sapi/v1/capital/deposit/address',
        { coin, network },
        cfg.apiKey,
        cfg.secretKey
      );
      res.json({
        configured: true,
        address: result.address || '',
        tag: result.tag || '',
        coin,
        network,
      });
    } catch (err) {
      console.error('Binance deposit address fetch failed:', (err as Error).message);
      res.status(502).json({
        configured: true,
        error: 'Unable to fetch deposit address from Binance right now.',
      });
    }
  });

  // Create & Track Payment Order (auto-creates real Binance Pay checkout if merchant keys exist)
  app.post('/api/payments/binance/create-order', async (req: Request, res: Response) => {
    const { orderId, amountUsd, methodId, receivingAddress } = req.body ?? {};

    if (typeof orderId !== 'string' || !VALID_ORDER_ID_RE.test(orderId)) {
      res.status(400).json({ error: 'Invalid orderId format.' });
      return;
    }
    const numericAmount = Number(amountUsd);
    if (!Number.isFinite(numericAmount) || numericAmount < 1 || numericAmount > 100000) {
      res.status(400).json({ error: 'Invalid deposit amount.' });
      return;
    }
    if (typeof methodId !== 'string' || !methodId) {
      res.status(400).json({ error: 'Invalid payment method.' });
      return;
    }

    const existing = ordersById.get(orderId);
    if (existing) {
      res.json({ ok: true, mode: existing.mode, order: existing });
      return;
    }

    const cfg = getBinanceConfig();
    const netMeta = NETWORK_MAP[methodId];
    const currency: 'USDT' | 'USDC' = netMeta?.coin || 'USDT';
    const merchantTradeNo = `QXP${orderId.replace(/[^a-zA-Z0-9]/g, '')}${Date.now().toString().slice(-6)}`.slice(0, 32);
    const now = Date.now();
    let resolvedAddress = typeof receivingAddress === 'string' ? receivingAddress.trim() : '';

    // If Spot API is configured for an on-chain network, try fetching your live Binance deposit address
    if (cfg.binanceAccountConfigured && netMeta) {
      try {
        const depAddr = await callBinanceSpotApi<{ address?: string }>(
          '/sapi/v1/capital/deposit/address',
          { coin: netMeta.coin, network: netMeta.network },
          cfg.apiKey,
          cfg.secretKey
        );
        if (depAddr?.address) {
          resolvedAddress = depAddr.address;
        }
      } catch {
        // Fallback to configured address if Spot key has restricted permissions
      }
    }

    const order: TrackedOrder = {
      orderId,
      merchantTradeNo,
      methodId,
      currency,
      amountUsd: Number(numericAmount.toFixed(2)),
      receivingAddress: resolvedAddress,
      mode: cfg.activeMode,
      status: 'PENDING',
      createdAt: now,
      expireTime: now + 3 * 3600 * 1000,
    };

    // Official Binance Pay Merchant Checkout creation
    if (cfg.binancePayConfigured && methodId === 'binance-pay') {
      try {
        const appUrl = (process.env.APP_URL || '').trim().replace(/\/$/, '');
        const hasValidAppUrl = Boolean(appUrl && appUrl.startsWith('https://'));

        const payload: Record<string, unknown> = {
          env: { terminalType: 'WEB' },
          merchantTradeNo,
          orderAmount: Number(numericAmount.toFixed(2)),
          currency: 'USDT',
          description: `Quotex Deposit ID: ${orderId}`,
          goodsDetails: [
            {
              goodsType: '02',
              goodsCategory: 'Z000',
              referenceGoodsId: orderId,
              goodsName: `Quotex Pro Deposit $${numericAmount.toFixed(2)}`,
              goodsDetail: `Account deposit order ${orderId}`,
            },
          ],
        };

        if (hasValidAppUrl) {
          payload.webhookUrl = `${appUrl}/api/payments/binance/webhook`;
          payload.returnUrl = appUrl;
          payload.cancelUrl = appUrl;
        }

        const bpay = await callBinancePayApi<{
          prepayId: string;
          checkoutUrl: string;
          qrcodeLink: string;
          qrContent: string;
          expireTime: number;
        }>('/binancepay/openapi/v3/order', payload, cfg.payApiKey, cfg.paySecretKey);

        if (bpay.status === 'SUCCESS' && bpay.data) {
          order.prepayId = bpay.data.prepayId;
          order.checkoutUrl = bpay.data.checkoutUrl;
          order.qrcodeLink = bpay.data.qrcodeLink;
          order.qrContent = bpay.data.qrContent;
          order.expireTime = bpay.data.expireTime || order.expireTime;
        } else {
          res.status(502).json({
            error: bpay.errorMessage || 'Binance Pay rejected order creation.',
          });
          return;
        }
      } catch (err) {
        console.error('Binance Pay create-order failed:', (err as Error).message);
        res.status(502).json({
          error: 'Failed to create Binance Pay order. Please check Binance Pay API credentials.',
        });
        return;
      }
    }

    ordersById.set(order.orderId, order);
    ordersByTradeNo.set(order.merchantTradeNo, order);

    res.json({
      ok: true,
      mode: order.mode,
      order,
    });
  });

  // Live Order Status Poll + Automatic Binance Verification
  const handleCheckAndVerify = async (req: Request, res: Response) => {
    const orderId = String(req.method === 'GET' ? req.query.orderId || '' : req.body?.orderId || '').trim();
    const rawTrxId =
      req.method === 'POST' && typeof req.body?.trxId === 'string' ? req.body.trxId.trim() : '';
    const submittedTrxId = rawTrxId.slice(0, 128);

    if (!VALID_ORDER_ID_RE.test(orderId)) {
      res.status(400).json({ error: 'Invalid orderId.' });
      return;
    }

    const order = ordersById.get(orderId);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    if (order.status === 'PAID') {
      res.json({ verified: true, status: 'PAID', mode: order.mode, order });
      return;
    }

    const cfg = getBinanceConfig();

    // 1. Official Binance Pay Order Query
    if (cfg.binancePayConfigured && order.mode === 'binance_pay') {
      try {
        const queryRes = await callBinancePayApi<{
          status: string;
          transactionId?: string;
          orderAmount?: string;
          payerInfo?: { firstName?: string; lastName?: string };
        }>(
          '/binancepay/openapi/v2/order/query',
          { merchantTradeNo: order.merchantTradeNo },
          cfg.payApiKey,
          cfg.paySecretKey
        );

        const bpayStatus = queryRes?.data?.status;
        if (bpayStatus === 'PAID') {
          const txKey = `bpay:${queryRes.data?.transactionId || order.merchantTradeNo}`;
          if (!claimedBinanceTxKeys.has(txKey)) {
            claimedBinanceTxKeys.add(txKey);
          }
          order.status = 'PAID';
          order.binanceTxId = queryRes.data?.transactionId || order.merchantTradeNo;
          order.receivedAmount = Number.parseFloat(queryRes.data?.orderAmount || String(order.amountUsd));
          order.payerInfo = queryRes.data?.payerInfo?.firstName || 'Binance Pay';
          order.verificationSource = 'binance_pay_query';
          order.verifiedAt = Date.now();
          res.json({ verified: true, status: 'PAID', mode: order.mode, order });
          return;
        }

        if (bpayStatus === 'EXPIRED' || bpayStatus === 'CANCELED' || bpayStatus === 'ERROR') {
          order.status = bpayStatus === 'EXPIRED' ? 'EXPIRED' : 'FAILED';
        }

        res.json({ verified: false, status: order.status, mode: order.mode, order });
        return;
      } catch (err) {
        console.error('Binance Pay order query failed:', (err as Error).message);
        res.status(502).json({
          verified: false,
          status: 'PENDING',
          error: 'Temporary error querying Binance Pay. Retrying automatically.',
          order,
        });
        return;
      }
    }

    // 2. Binance Spot / Pay Account History Auto-Match
    if (cfg.binanceAccountConfigured) {
      const check = await verifyViaBinanceAccountApi(
        order,
        cfg.apiKey,
        cfg.secretKey,
        submittedTrxId
      );

      if (check.verified) {
        order.status = 'PAID';
        order.binanceTxId = check.txId;
        order.receivedAmount = check.receivedAmount ?? order.amountUsd;
        order.payerInfo = check.payerInfo || 'Binance Account';
        order.verificationSource = 'binance_account_api';
        order.verifiedAt = Date.now();
        res.json({ verified: true, status: 'PAID', mode: order.mode, order });
        return;
      }

      res.json({
        verified: false,
        status: 'PENDING',
        mode: order.mode,
        error: check.error,
        order,
      });
      return;
    }

    // 3. Unconfigured state (never fake verification)
    res.json({
      verified: false,
      status: 'UNCONFIGURED',
      mode: 'unconfigured',
      message: 'Binance API keys are not configured on the server yet.',
      order,
    });
  };

  app.get('/api/payments/binance/order-status', handleCheckAndVerify);
  app.post('/api/payments/binance/verify', handleCheckAndVerify);

  // Binance Pay Webhook Receiver with Signature Verification
  app.post('/api/payments/binance/webhook', async (req: Request, res: Response) => {
    const cfg = getBinanceConfig();
    if (!cfg.binancePayConfigured) {
      res.status(401).json({ returnCode: 'FAIL', returnMessage: 'Binance Pay not configured' });
      return;
    }

    const timestamp = String(req.header('BinancePay-Timestamp') || '');
    const nonce = String(req.header('BinancePay-Nonce') || '');
    const signature = String(req.header('BinancePay-Signature') || '');
    const rawBody = (req as Request & { rawBody?: string }).rawBody || '';

    if (!timestamp || !nonce || !signature || !rawBody) {
      res.status(400).json({ returnCode: 'FAIL', returnMessage: 'Missing BinancePay signature headers' });
      return;
    }

    try {
      const certRes = await callBinancePayApi<Array<{ certSerial: string; certPublic: string }>>(
        '/binancepay/openapi/certificates',
        {},
        cfg.payApiKey,
        cfg.paySecretKey
      );

      const certs = Array.isArray(certRes.data) ? certRes.data : [];
      const payloadToVerify = `${timestamp}\n${nonce}\n${rawBody}\n`;
      const sigBuffer = Buffer.from(signature, 'base64');

      const signatureValid = certs.some((c) => {
        try {
          const verifier = crypto.createVerify('RSA-SHA256');
          verifier.update(payloadToVerify);
          verifier.end();
          return verifier.verify(c.certPublic, sigBuffer);
        } catch {
          return false;
        }
      });

      if (!signatureValid) {
        res.status(401).json({ returnCode: 'FAIL', returnMessage: 'Invalid webhook signature' });
        return;
      }

      const event = req.body as {
        bizType?: string;
        bizStatus?: string;
        data?: string;
      };

      if (event.bizType === 'PAY' && event.bizStatus === 'PAY_SUCCESS' && event.data) {
        const parsedData = JSON.parse(event.data) as {
          merchantTradeNo?: string;
          transactionId?: string;
          totalFee?: number;
        };
        const order = parsedData.merchantTradeNo
          ? ordersByTradeNo.get(parsedData.merchantTradeNo)
          : undefined;
        if (order && order.status !== 'PAID') {
          const txKey = `bpay:${parsedData.transactionId || order.merchantTradeNo}`;
          claimedBinanceTxKeys.add(txKey);
          order.status = 'PAID';
          order.binanceTxId = parsedData.transactionId || order.merchantTradeNo;
          order.receivedAmount = parsedData.totalFee ?? order.amountUsd;
          order.verificationSource = 'binance_pay_webhook';
          order.verifiedAt = Date.now();
        }
      }

      res.json({ returnCode: 'SUCCESS', returnMessage: null });
    } catch (err) {
      console.error('Binance webhook verification failed:', err);
      res.status(500).json({ returnCode: 'FAIL', returnMessage: 'Verification error' });
    }
  });

  // Mount Vite middleware in dev, or serve production dist in prod
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

createServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
