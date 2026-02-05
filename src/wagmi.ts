import { getDefaultConfig } from '@rainbow-me/rainbowkit';
import { http } from 'wagmi';
import {
  arbitrum,
  base,
  mainnet,
  optimism,
  polygon,
  sepolia,
  foundry,
} from 'wagmi/chains';

export const config = getDefaultConfig({
  appName: 'My RainbowKit App',
  projectId: process.env.NEXT_PUBLIC_WC_PROJECT_ID || "YOUR_PROJECT_ID_MISSING",
  chains: [
    // 建议将 foundry 放在第一位，这样页面加载后默认连接本地链
    ...(process.env.NODE_ENV === 'development' ? [foundry] : []),
    mainnet,
    polygon,
    optimism,
    arbitrum,
    base,
    ...(process.env.NEXT_PUBLIC_ENABLE_TESTNETS === 'true' ? [sepolia] : []),
  ] as any,
  transports: {
    [mainnet.id]: http(),
    [polygon.id]: http(),
    [optimism.id]: http(),
    [arbitrum.id]: http(),
    [base.id]: http(),
    [sepolia.id]: http(),
    // 明确告诉前端：如果遇到 foundry 链，就去访问本机的 8545
    [foundry.id]: http('http://127.0.0.1:8545'), 
  },
  ssr: true,
});
