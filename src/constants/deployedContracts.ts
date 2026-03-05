import BankABI from './Bank.json';

const deployedContracts = {
    Bank: {
      address: process.env.NEXT_PUBLIC_CONTRACT_BANK_ADDRESS as `0x${string}`,
      abi: BankABI
    }
  } as const;
  
  export default deployedContracts;