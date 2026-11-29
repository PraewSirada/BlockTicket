
import BlockTicketABI from "./abi/BlockTicket.json";

export const CONTRACT_ADDRESS =
  "0x1a761811A5dB4784dfE41d245d42F08F0BAFA2B2";

export const SEPOLIA_CHAIN_ID = 11155111;

export const CONTRACT_ABI = BlockTicketABI;

export const SEPOLIA_RPC_URL =
  import.meta.env.VITE_SEPOLIA_RPC_URL || "https://ethereum-sepolia-rpc.publicnode.com";
