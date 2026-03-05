import { ConnectButton } from '@rainbow-me/rainbowkit';
import type { NextPage } from 'next';
import Head from 'next/head';
import styles from '../styles/Home.module.css';
import { useAccount, useBalance } from 'wagmi';
import { formatEther } from 'viem';
import deployedContracts from '../constants/deployedContracts';
import { useBankRead, useBankWrite } from '../hooks/useBank';
import { useState } from 'react';

const Bank: NextPage = () => {
  // 获取当前登录的钱包地址
  const { address: walletAddress } = useAccount();
  // 管理员地址
  const admin = useBankRead('ADMIN');
  // 管理员地址展示
  const getAdminDisplay = () => {
    if (admin.isPending) {
      return '加载中...';
    }

    if (admin.error) {
      return <span className="text-red-500">获取失败</span>; 
    }
  
    if (!admin.data) {
      return '无数据';
    }
    return admin.data as string;
  };


  // 合约余额
  const bankBalance = useBalance({ address: deployedContracts.Bank.address });
  // 合约余额展示
  const getBankBalanceDisplay = () => {
    if (bankBalance.isPending) {
      return '加载中...';
    }

    if (bankBalance.error) {
      return <span className="text-red-500">获取失败</span>; 
    }
  
    const data = bankBalance.data;
    if (!data) {
      return '无数据';
    }
    
    const formattedValue = formatEther(data.value); 
    return `${formattedValue} ${data.symbol}`;
  };


  // 存款排行
  const topDepositors = useBankRead('getTopDepositors', [], { query: {refetchInterval:5000} });
  // 存款排行展示
  const getTopDepositorsDisplay = () => {
    if (topDepositors.isLoading){
      return <div className="animate-pulse">加载中...</div>;
    }

    if (topDepositors.error) {
      return <div className="text-red-500">获取失败</div>; 
    }

    // 保护性解构
    const [addresses, amounts] = (topDepositors.data as [string[], bigint[]]) || [[], []];

    // 只有当有数据时才合并，过滤掉全 0 的空地址（合约初始化可能返回 [0x0, 0x0, 0x0]）
    const list = addresses
      .map((addr, i) => ({ address: addr, amount: amounts[i] }))
      .filter(item => item.address !== '0x0000000000000000000000000000000000000000');

    if (list.length === 0) {
      return <div>暂无存款记录</div>;
    }

    return (
      <div className="overflow-hidden rounded-lg border border-gray-200 shadow-sm">
        <table className="min-w-full divide-y divide-gray-200 bg-white">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">排名</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">地址</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">存款金额</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {list.map((item, index) => (
              <tr key={item.address} className="hover:bg-gray-50 transition-colors">
                <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-blue-600">
                  #{index + 1}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-600">
                  {/* 缩略地址展示: 0x1234...abcd */}
                  {`${item.address.slice(0, 6)}...${item.address.slice(-4)}`}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-medium text-gray-900">
                  {Number(formatEther(item.amount)).toFixed(4)} ETH
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };


  // 我的存款
  const walletDeposit = useBankRead('deposits', [walletAddress]);
  // 我的存款展示
  const getWalletDepositDisplay = () => {
    if (walletDeposit.isPending) {
      return (
        <div>加载中...</div>
      );
    }

    if (walletDeposit.error) {
      return (
        <div><span className="text-red-500">获取失败</span></div>
      ); 
    }
  
    const data = walletDeposit.data;
    if (!data) {
      return (
        <div>无数据</div>
      );
    }
    
    return (
      <div>
        我的存款: {data ? formatEther(data) : '0'} ETH
      </div>
    );
  };


  // 存入
  const { deposit, isPending: isDepositPending, isConfirming: isDepositConfirming, isSuccess: isDepositSuccess } = useBankWrite();

  // 定义一个状态来记录输入框里的钱
  const [amount, setAmount] = useState('');
  // 存款按钮的点击事件
  const handleDepositClick = () => {
    if (!amount || parseFloat(amount) <= 0) {
      alert("请输入正确的金额");
      return;
    }
    // 直接调用 hook 里的方法
    deposit(amount);
  };
  // 存入展示
  const depositDisplay = () => {

    return (
      <div className="mt-6 p-4 border rounded-lg bg-gray-50">       
        <input 
          type="number" 
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="例如: 0.1"
          className="border p-2 rounded mr-2 text-black"
          disabled={isDepositPending || isDepositConfirming} 
        />

        <button 
          onClick={handleDepositClick}
          disabled={isDepositPending || isDepositConfirming}
          className="bg-blue-500 text-white px-4 py-2 rounded disabled:bg-gray-400"
        >
          {isDepositPending ? '请在钱包确认...' : isDepositConfirming ? '交易打包中...' : '立即存款'}
        </button>

        {isDepositSuccess && <p className="text-green-500 mt-2">✅ 存款成功！</p>}
      </div>
    );
  };


  // 提取国库资金
  const { withdraw, isPending: isWithdrawPending, isConfirming: isWithdrawConfirming } = useBankWrite();
  // 取款点击事件
  const handleWithdrawClick = () => {
    if (confirm("确定要提取合约内的全部余额吗？(仅限管理员)")) {
      withdraw();
    }
  };
  // 取款展示
  const withdrawDisplay = () => {
    return (
      <div className="mt-4">
        <button 
          onClick={handleWithdrawClick}
          // 逻辑：如果不是管理员，或者正在交易中，则禁用
          disabled={walletAddress !== admin.data || isWithdrawPending || isWithdrawConfirming}
          className={`px-4 py-2 rounded font-bold text-white ${walletAddress === admin.data ? 'bg-red-500 hover:bg-red-600' : 'bg-gray-300 cursor-not-allowed'}`}
        >
          {isWithdrawPending ? '签名中...' : isWithdrawConfirming ? '交易中...' : '提取国库资金'}
        </button>
        
        {walletAddress !== admin.data && walletAddress && (
          <p className="text-xs text-gray-400 mt-1">提示：您不是管理员，无权取款</p>
        )}
      </div>
    );
  };

  return (
    <div className={styles.container}>
      <Head>
        <title>Bank Contract</title>
      </Head>

      <main className={styles.main}>
        <ConnectButton />
        <h1 className={styles.title}>Bank Contract</h1>
        <p className={styles.description}>Bank合约</p>
        <div>
          <h2>基础信息</h2>
          <div>
            <p>合约地址: {deployedContracts.Bank.address}</p>
            <p>管理员地址: {getAdminDisplay()}</p>
            <p>国库金额: {getBankBalanceDisplay()}   <button onClick={() => bankBalance.refetch()}>刷新国库金额</button></p>
          </div>
        </div>

        <div>
          <h2>存款排行</h2>
          <div>{getTopDepositorsDisplay()}</div>
        </div>

        <div>
          <h2>我的存款</h2>
          <div>
            {getWalletDepositDisplay()}
            <button onClick={() => walletDeposit.refetch()}>刷新</button>
          </div>
        </div>

        <div>
          <h2>存入</h2>
          <div>
            {depositDisplay()}
          </div>
        </div>

        <div>
          <h2>提取国库资金</h2>
          <div>
            {withdrawDisplay()}
          </div>
        </div>

      </main>

      <footer className={styles.footer}>
      </footer>
    </div>
  );
};

export default Bank;
