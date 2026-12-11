import { PaymentLogoId } from '../components/PaymentLogos';

export type PaymentTab = 'popular' | 'epay' | 'crypto';

export interface PaymentMethod {
  id: string;
  logoId: PaymentLogoId;
  name: string;
  minAmount: number;
  minLabel: string;
  maxAmount: number;
  maxLabel: string;
  category: 'epay' | 'crypto';
  isPopular: boolean;
  popularOrder?: number;
  cryptoOrder?: number;
  networkLabel: string;
  accountLabel: string;
  defaultAddress: string;
  currencyType: 'bdt' | 'usd';
  instructions: string[];
  unavailable?: boolean;
  unavailableReason?: string;
}

export const PAYMENT_METHODS: PaymentMethod[] = [
  {
    id: 'binance-pay',
    logoId: 'binance',
    name: 'Binance Pay',
    minAmount: 10,
    minLabel: 'Min. $10.00',
    maxAmount: 50000,
    maxLabel: '$50,000.00',
    category: 'crypto',
    isPopular: true,
    popularOrder: 1,
    cryptoOrder: 2,
    networkLabel: 'Binance Pay Instant',
    accountLabel: 'Binance Pay ID',
    defaultAddress: '849201475',
    currencyType: 'usd',
    instructions: [
      'Open the Binance App and tap the Pay icon in the top-right corner.',
      'Select Send, enter the Binance Pay ID above, or scan the QR code.',
      'Complete the transfer in USDT and enter the Order / Reference ID below.',
    ],
  },
  {
    id: 'bkash-p2c',
    logoId: 'bkash',
    name: 'Bkash (P2C)',
    minAmount: 10,
    minLabel: 'Min. $10.00',
    maxAmount: 2500,
    maxLabel: '$2,500.00',
    category: 'epay',
    isPopular: true,
    popularOrder: 2,
    networkLabel: 'bKash P2C · Instant Mobile Banking',
    accountLabel: 'bKash Payment Number',
    defaultAddress: '01700-000000',
    currencyType: 'bdt',
    unavailable: true,
    unavailableReason: 'Temporarily not available',
    instructions: [
      'Open your bKash App or dial *247# and choose Payment / Send Money.',
      'Enter the bKash number above and send the exact BDT equivalent amount.',
      'Copy the 10-character bKash TrxID from your confirmation SMS and submit below.',
    ],
  },
  {
    id: 'nagad-p2c',
    logoId: 'nagad',
    name: 'Nagad (P2C)',
    minAmount: 10,
    minLabel: 'Min. $10.00',
    maxAmount: 2500,
    maxLabel: '$2,500.00',
    category: 'epay',
    isPopular: true,
    popularOrder: 3,
    networkLabel: 'Nagad P2C · Instant Mobile Banking',
    accountLabel: 'Nagad Payment Number',
    defaultAddress: '01800-000000',
    currencyType: 'bdt',
    unavailable: true,
    unavailableReason: 'Temporarily not available',
    instructions: [
      'Open your Nagad App or dial *167# and select Merchant Pay / Send Money.',
      'Enter the Nagad number above and confirm the BDT total shown.',
      'Enter your Nagad Transaction ID (TxnID) and sender phone number to confirm.',
    ],
  },
  {
    id: 'usdt-bep20',
    logoId: 'usdt-bep20',
    name: 'USDT (BEP-20)',
    minAmount: 20,
    minLabel: 'Min. $20.00',
    maxAmount: 50000,
    maxLabel: '$50,000.00',
    category: 'crypto',
    isPopular: true,
    popularOrder: 4,
    cryptoOrder: 10,
    networkLabel: 'BNB Smart Chain (BEP-20)',
    accountLabel: 'BEP-20 Deposit Address',
    defaultAddress: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
    currencyType: 'usd',
    instructions: [
      'Ensure you select BNB Smart Chain (BEP-20) when withdrawing USDT.',
      'Send the exact USDT amount to the wallet address or scan the QR code.',
      'Paste your transaction hash (TxHash) below to record the payment.',
    ],
  },
  {
    id: 'bybit-pay',
    logoId: 'bybit',
    name: 'Bybit Pay',
    minAmount: 10,
    minLabel: 'Min. $10.00',
    maxAmount: 50000,
    maxLabel: '$50,000.00',
    category: 'crypto',
    isPopular: true,
    popularOrder: 5,
    cryptoOrder: 1,
    networkLabel: 'Bybit Internal Transfer / Pay',
    accountLabel: 'Bybit UID / Pay ID',
    defaultAddress: '104928371',
    currencyType: 'usd',
    instructions: [
      'Open Bybit App, go to Assets -> Funding -> Bybit Pay or Internal Transfer.',
      'Enter the Bybit UID above and send USDT with zero fee.',
      'Submit your Bybit Order ID below to confirm receipt.',
    ],
  },
  {
    id: 'usdt-trc20',
    logoId: 'usdt-trc20',
    name: 'USDT (TRC-20)',
    minAmount: 10,
    minLabel: 'Min. $10.00',
    maxAmount: 50000,
    maxLabel: '$50,000.00',
    category: 'crypto',
    isPopular: true,
    popularOrder: 6,
    cryptoOrder: 3,
    networkLabel: 'TRON Network (TRC-20)',
    accountLabel: 'TRC-20 Wallet Address',
    defaultAddress: 'TQn9Y2khEsLJW1ChVWFMSMeRDow5KcbLSE',
    currencyType: 'usd',
    instructions: [
      'Select TRON (TRC-20) network carefully before sending USDT.',
      'Transfer USDT to the TRC-20 address above.',
      'Paste the TRON TxHash below after network confirmation.',
    ],
  },
  {
    id: 'kucoin-pay',
    logoId: 'kucoin',
    name: 'Kucoin Pay',
    minAmount: 10,
    minLabel: 'Min. $10.00',
    maxAmount: 50000,
    maxLabel: '$50,000.00',
    category: 'crypto',
    isPopular: true,
    popularOrder: 7,
    cryptoOrder: 9,
    networkLabel: 'KuCoin Pay · Instant Zero-Fee',
    accountLabel: 'KuCoin UID',
    defaultAddress: '62918403',
    currencyType: 'usd',
    instructions: [
      'Open KuCoin App and select KuCoin Pay or Internal Transfer.',
      'Send USDT to the KuCoin UID shown above.',
      'Paste the transfer confirmation ID below to mark payment received.',
    ],
  },
  {
    id: 'usdt-erc20',
    logoId: 'usdt-erc20',
    name: 'USDT (ERC-20)',
    minAmount: 50,
    minLabel: 'Min. $50.00',
    maxAmount: 50000,
    maxLabel: '$50,000.00',
    category: 'crypto',
    isPopular: true,
    popularOrder: 8,
    cryptoOrder: 4,
    networkLabel: 'Ethereum Network (ERC-20)',
    accountLabel: 'ERC-20 Wallet Address',
    defaultAddress: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
    currencyType: 'usd',
    instructions: [
      'Select Ethereum (ERC-20) network and send at least $50.00 USDT.',
      'Verify gas fees in your wallet before broadcasting the transaction.',
      'Enter the Ethereum TxHash below once confirmed on-chain.',
    ],
  },
  {
    id: 'usdt-polygon',
    logoId: 'usdt-polygon',
    name: 'USDT (Polygon)',
    minAmount: 10,
    minLabel: 'Min. $10.00',
    maxAmount: 50000,
    maxLabel: '$50,000.00',
    category: 'crypto',
    isPopular: false,
    cryptoOrder: 5,
    networkLabel: 'Polygon PoS Network',
    accountLabel: 'Polygon Wallet Address',
    defaultAddress: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
    currencyType: 'usd',
    instructions: [
      'Select Polygon (MATIC) network when transferring USDT.',
      'Send a minimum of $10.00 USDT to the Polygon address above.',
      'Paste the Polygonscan TxHash below to confirm.',
    ],
  },
  {
    id: 'usdc-erc20',
    logoId: 'usdc-erc20',
    name: 'USDC (ERC-20)',
    minAmount: 10,
    minLabel: 'Min. $10.00',
    maxAmount: 50000,
    maxLabel: '$50,000.00',
    category: 'crypto',
    isPopular: false,
    cryptoOrder: 6,
    networkLabel: 'Ethereum Network (ERC-20)',
    accountLabel: 'ERC-20 USDC Address',
    defaultAddress: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
    currencyType: 'usd',
    instructions: [
      'Send USDC strictly over the Ethereum (ERC-20) network.',
      'Minimum receiving amount is $10.00 USDC.',
      'Provide the transaction hash below once confirmed.',
    ],
  },
  {
    id: 'usdc-polygon',
    logoId: 'usdc-polygon',
    name: 'USDC (Polygon)',
    minAmount: 10,
    minLabel: 'Min. $10.00',
    maxAmount: 50000,
    maxLabel: '$50,000.00',
    category: 'crypto',
    isPopular: false,
    cryptoOrder: 7,
    networkLabel: 'Polygon PoS Network',
    accountLabel: 'Polygon USDC Address',
    defaultAddress: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
    currencyType: 'usd',
    instructions: [
      'Send USDC on the Polygon network to the address above.',
      'Minimum receiving amount is $10.00 USDC.',
      'Submit the TxHash below to verify payment.',
    ],
  },
  {
    id: 'usdc-bep20',
    logoId: 'usdc-bep20',
    name: 'USDC (BEP-20)',
    minAmount: 10,
    minLabel: 'Min. $10.00',
    maxAmount: 50000,
    maxLabel: '$50,000.00',
    category: 'crypto',
    isPopular: false,
    cryptoOrder: 8,
    networkLabel: 'BNB Smart Chain (BEP-20)',
    accountLabel: 'BEP-20 USDC Address',
    defaultAddress: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
    currencyType: 'usd',
    instructions: [
      'Select BNB Smart Chain (BEP-20) and send USDC to the address above.',
      'Minimum receiving amount is $10.00 USDC.',
      'Submit your TxHash below once transferred.',
    ],
  },
];

export const POPULAR_METHODS = PAYMENT_METHODS.filter((m) => m.isPopular).sort(
  (a, b) => (a.popularOrder ?? 99) - (b.popularOrder ?? 99)
);

export const EPAY_METHODS = PAYMENT_METHODS.filter((m) => m.category === 'epay');

export const CRYPTO_METHODS = PAYMENT_METHODS.filter((m) => m.category === 'crypto').sort(
  (a, b) => (a.cryptoOrder ?? 99) - (b.cryptoOrder ?? 99)
);
