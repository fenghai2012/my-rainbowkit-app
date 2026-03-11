import { ConnectButton } from '@rainbow-me/rainbowkit';
import type { NextPage } from 'next';
import Head from 'next/head';
import styles from '../styles/Home.module.css';
import { useAccount, useBalance } from 'wagmi';
import { formatEther } from 'viem';
import deployedContracts from '../constants/deployedContracts';
import { useBankRead, useBankWrite } from '../hooks/useBank';
import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";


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
      <Table className="w-[600px]">
        <TableCaption>展示存款排行前三</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[100px]">排名</TableHead>
            <TableHead>地址</TableHead>
            <TableHead>存款金额</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {list.map((item, index) => (
            <TableRow key={item.address}>
              <TableCell className="font-medium">#{index + 1}</TableCell>
              <TableCell>{`${item.address.slice(0, 6)}...${item.address.slice(-4)}`}</TableCell>
              <TableCell>{Number(formatEther(item.amount)).toFixed(4)} ETH</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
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
      <div className="flex items-center gap-2">       
        <span className="text-green-600">{data ? formatEther(data) : '0'} ETH</span>
        <Button variant="outline" onClick={() => walletDeposit.refetch()}>刷新</Button>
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
      <div className="flex items-center gap-2">       
        <Input className="border p-2 rounded mr-2 text-black w-128"
          type="number"  
          value={amount} 
          onChange={(e) => setAmount(e.target.value)}
          placeholder="例如: 0.1" 
          step="0.0001"
          disabled={isDepositPending || isDepositConfirming} />

        <Button variant="default" onClick={handleDepositClick} disabled={isDepositPending || isDepositConfirming}>
          {isDepositPending ? '请在钱包确认...' : isDepositConfirming ? '交易打包中...' : '立即存款'}
        </Button>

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
      <div className="flex items-center gap-2">
        <Button variant="destructive" onClick={handleWithdrawClick}
          disabled={walletAddress !== admin.data || isWithdrawPending || isWithdrawConfirming}>
          {isWithdrawPending ? '签名中...' : isWithdrawConfirming ? '交易中...' : '提取国库资金'}
        </Button>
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

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-left w-[120px]">功能</TableHead>
              <TableHead>内容</TableHead>
            </TableRow>
          </TableHeader>
          
          <TableBody>
            <TableRow>
              <TableCell className="font-medium">基本信息</TableCell>
              <TableCell>
                <div className="flex items-center gap-2">
                  <Alert className="w-256">
                    <AlertDescription>
                      <p>合约地址: {deployedContracts.Bank.address}</p>
                      <p>管理员地址: {getAdminDisplay()}</p>
                      <p>国库金额: {getBankBalanceDisplay()}</p>
                      </AlertDescription>
                  </Alert>
                  <Button variant="outline" onClick={() => bankBalance.refetch()}>刷新</Button>
                </div>
              </TableCell>
            </TableRow>

            <TableRow>
              <TableCell className="font-medium">存款排行</TableCell>
              <TableCell>
                {getTopDepositorsDisplay()}
              </TableCell>
            </TableRow>

            <TableRow>
              <TableCell className="font-medium">我的存款</TableCell>
              <TableCell>
                {getWalletDepositDisplay()}
              </TableCell>
            </TableRow>

            <TableRow>
              <TableCell className="font-medium">存入</TableCell>
              <TableCell>
                {depositDisplay()}
              </TableCell>
            </TableRow>

            <TableRow>
              <TableCell className="font-medium">提取资金</TableCell>
              <TableCell>
                {withdrawDisplay()}
              </TableCell>
            </TableRow>

          </TableBody>
        </Table>

      </main>

      <footer className={styles.footer}>
      </footer>
    </div>
  );
};

export default Bank;
