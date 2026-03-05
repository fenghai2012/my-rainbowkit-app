import { useReadContract, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import deployedContracts from '../constants/deployedContracts';
import { parseEther } from 'viem';

export function useBankRead(functionName: string, args: any[] = [], options: any = {}) {
    return useReadContract({
      address: deployedContracts.Bank.address,
      abi: deployedContracts.Bank.abi,
      functionName: functionName,
      args,
      ...options, // 将 query 等配置透传进去
    }) as any;
  }

  export function useBankWrite() {
    const { data: hash, error, isPending, writeContract } = useWriteContract();
    // 获取交易确认状态（这才是真正的“等待中”）
    const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({hash,});
  
    const deposit = (amount: string) => {
      try {
        // 只有合法的数字字符串才能被转换
        const value = parseEther(amount);
        
        writeContract({
          address: deployedContracts.Bank.address,
          abi: deployedContracts.Bank.abi,
          functionName: 'deposit',
          value, 
        });
      } catch (err) {
        console.error("金额转换失败:", err);
      }
    };

    // 取款：不需要参数，不需要 value
    const withdraw = () => {
      writeContract({
        address: deployedContracts.Bank.address,
        abi: deployedContracts.Bank.abi,
        functionName: 'withdraw',
      });
    };
  
    return {
      deposit,
      withdraw,
      hash,
      error,
      isPending,      // 钱包弹出等待签名
      isConfirming,   // 链上正在打包交易
      isSuccess,      // 交易成功
    };
  }