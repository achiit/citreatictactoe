"use client";

import React, { useEffect, useState } from "react";
import { ethers } from "ethers";
import { useWeb3React } from "@web3-react/core";
import { InjectedConnector } from "@web3-react/injected-connector";
import styles from "./page.module.css";

const injected = new InjectedConnector({
  supportedChainIds: [5115], // Citrea testnet
});

const contractAddress = "0x9d660136d53af48f198fa996960c80ed65548c3c";
const contractABI = [
	{
		"inputs": [],
		"stateMutability": "nonpayable",
		"type": "constructor"
	},
	{
		"inputs": [],
		"name": "GameNotActive",
		"type": "error"
	},
	{
		"inputs": [],
		"name": "InsufficientPayment",
		"type": "error"
	},
	{
		"inputs": [],
		"name": "InvalidMove",
		"type": "error"
	},
	{
		"inputs": [],
		"name": "NoWinningsToWithdraw",
		"type": "error"
	},
	{
		"inputs": [],
		"name": "PaymentFailed",
		"type": "error"
	},
	{
		"anonymous": false,
		"inputs": [
			{
				"indexed": true,
				"internalType": "address",
				"name": "player",
				"type": "address"
			},
			{
				"indexed": false,
				"internalType": "bool",
				"name": "playerWon",
				"type": "bool"
			}
		],
		"name": "GameEnded",
		"type": "event"
	},
	{
		"anonymous": false,
		"inputs": [
			{
				"indexed": true,
				"internalType": "address",
				"name": "player",
				"type": "address"
			}
		],
		"name": "GameStarted",
		"type": "event"
	},
	{
		"inputs": [
			{
				"internalType": "uint256",
				"name": "position",
				"type": "uint256"
			}
		],
		"name": "makeMove",
		"outputs": [],
		"stateMutability": "nonpayable",
		"type": "function"
	},
	{
		"anonymous": false,
		"inputs": [
			{
				"indexed": true,
				"internalType": "address",
				"name": "player",
				"type": "address"
			},
			{
				"indexed": false,
				"internalType": "uint256",
				"name": "position",
				"type": "uint256"
			},
			{
				"indexed": false,
				"internalType": "bool",
				"name": "isPlayer",
				"type": "bool"
			}
		],
		"name": "MoveMade",
		"type": "event"
	},
	{
		"inputs": [],
		"name": "startGame",
		"outputs": [],
		"stateMutability": "payable",
		"type": "function"
	},
	{
		"inputs": [],
		"name": "withdrawWinnings",
		"outputs": [],
		"stateMutability": "nonpayable",
		"type": "function"
	},
	{
		"stateMutability": "payable",
		"type": "receive"
	},
	{
		"inputs": [],
		"name": "GAME_COST",
		"outputs": [
			{
				"internalType": "uint256",
				"name": "",
				"type": "uint256"
			}
		],
		"stateMutability": "view",
		"type": "function"
	},
	{
		"inputs": [
			{
				"internalType": "address",
				"name": "",
				"type": "address"
			}
		],
		"name": "games",
		"outputs": [
			{
				"internalType": "address",
				"name": "player",
				"type": "address"
			},
			{
				"internalType": "enum TicTacToeGame.GameState",
				"name": "state",
				"type": "uint8"
			},
			{
				"internalType": "bool",
				"name": "playerWon",
				"type": "bool"
			}
		],
		"stateMutability": "view",
		"type": "function"
	},
	{
		"inputs": [],
		"name": "getBoard",
		"outputs": [
			{
				"internalType": "enum TicTacToeGame.Player[9]",
				"name": "",
				"type": "uint8[9]"
			}
		],
		"stateMutability": "view",
		"type": "function"
	},
	{
		"inputs": [],
		"name": "getGameState",
		"outputs": [
			{
				"internalType": "enum TicTacToeGame.GameState",
				"name": "",
				"type": "uint8"
			}
		],
		"stateMutability": "view",
		"type": "function"
	},
	{
		"inputs": [],
		"name": "getWinnings",
		"outputs": [
			{
				"internalType": "uint256",
				"name": "",
				"type": "uint256"
			}
		],
		"stateMutability": "view",
		"type": "function"
	},
	{
		"inputs": [
			{
				"internalType": "address",
				"name": "",
				"type": "address"
			}
		],
		"name": "playerWinnings",
		"outputs": [
			{
				"internalType": "uint256",
				"name": "",
				"type": "uint256"
			}
		],
		"stateMutability": "view",
		"type": "function"
	},
	{
		"inputs": [],
		"name": "WINNING_REWARD",
		"outputs": [
			{
				"internalType": "uint256",
				"name": "",
				"type": "uint256"
			}
		],
		"stateMutability": "view",
		"type": "function"
	}
];

export default function Home() {
  const { activate, active, library, account } = useWeb3React<ethers.providers.Web3Provider>();
  const [contract, setContract] = useState<ethers.Contract | null>(null);
  const [board, setBoard] = useState<number[]>(Array(9).fill(0));
  const [gameState, setGameState] = useState(0);
  const [winnings, setWinnings] = useState("0");
  const [isConnecting, setIsConnecting] = useState(false);

  useEffect(() => {
    // Check if wallet was previously connected
    const checkConnection = async () => {
      try {
        if (typeof window !== 'undefined' && window.ethereum) {
          const provider = new ethers.providers.Web3Provider(window.ethereum as any);
          const accounts = await provider.listAccounts();
          if (accounts.length > 0) {
            await activate(injected);
          }
        }
      } catch (error) {
        console.error("Failed to reconnect wallet:", error);
      }
    };
    checkConnection();
  }, [activate]);

  useEffect(() => {
    if (library && account && typeof window !== 'undefined' && window.ethereum) {
      const provider = new ethers.providers.Web3Provider(window.ethereum as any);
      const signer = provider.getSigner();
      const gameContract = new ethers.Contract(contractAddress, contractABI, signer);
      setContract(gameContract);
      refreshGameState();
    }
  }, [library, account]);

  const connectWallet = async () => {
    if (isConnecting) return;
    setIsConnecting(true);
    try {
      const provider = new ethers.providers.Web3Provider(window.ethereum as any);
      
      // Request account access
      await provider.send("eth_requestAccounts", []);
      
      // Add Citrea testnet
      try {
        await provider.send("wallet_addEthereumChain", [{
          chainId: '0x13FB', // 5115 in hex
          chainName: 'Citrea Testnet',
          nativeCurrency: {
            name: 'Citrea BTC',
            symbol: 'cBTC',
            decimals: 18
          },
          rpcUrls: ['https://rpc.testnet.citrea.xyz'],
          blockExplorerUrls: ['https://explorer.testnet.citrea.xyz']
        }]);
      } catch (addError: any) {
        if (addError.code !== -32602) { // Ignore if chain already exists
          throw addError;
        }
      }
      
      // Switch to Citrea testnet
      await provider.send("wallet_switchEthereumChain", [{ chainId: '0x13FB' }]);
      
      // Activate web3-react with the provider
      await activate(injected);
    } catch (error) {
      console.error("Failed to connect wallet:", error);
    } finally {
      setIsConnecting(false);
    }
  };

  const refreshGameState = async () => {
    if (!contract) return;
    try {
      const [boardState, state, playerWinnings] = await Promise.all([
        contract.getBoard(),
        contract.getGameState(),
        contract.getWinnings(),
      ]);
      setBoard(boardState);
      setGameState(state);
      setWinnings(ethers.utils.formatEther(playerWinnings));
    } catch (error) {
      console.error("Error refreshing game state:", error);
    }
  };

  const startGame = async () => {
    if (!contract) return;
    try {
      const tx = await contract.startGame({
        value: ethers.utils.parseEther("0.001"),
      });
      await tx.wait();
      refreshGameState();
    } catch (error) {
      console.error("Error starting game:", error);
    }
  };

  const makeMove = async (position: number) => {
    if (!contract) return;
    try {
      const tx = await contract.makeMove(position);
      await tx.wait();
      refreshGameState();
    } catch (error) {
      console.error("Error making move:", error);
    }
  };

  const withdrawWinnings = async () => {
    if (!contract) return;
    try {
      const tx = await contract.withdrawWinnings();
      await tx.wait();
      refreshGameState();
    } catch (error) {
      console.error("Error withdrawing winnings:", error);
    }
  };

  const renderCell = (position: number) => {
    const value = board[position];
    return (
      <button
        className={styles.cell}
        onClick={() => makeMove(position)}
        disabled={value !== 0 || gameState !== 1}
      >
        {value === 1 ? "X" : value === 2 ? "O" : ""}
      </button>
    );
  };

  return (
    <main className={styles.main}>
      <h1>Web3 Tic Tac Toe</h1>
      {!active ? (
        <button className={styles.button} onClick={connectWallet} disabled={isConnecting}>
          {isConnecting ? "Connecting..." : "Connect Wallet"}
        </button>
      ) : (
        <div className={styles.game}>
          <div className={styles.info}>
            <p>Account: {account}</p>
            <p>Winnings: {winnings} cBTC</p>
            {parseFloat(winnings) > 0 && (
              <button className={styles.button} onClick={withdrawWinnings}>
                Withdraw Winnings
              </button>
            )}
          </div>
          <div className={styles.board}>
            <div className={styles.row}>
              {renderCell(0)}
              {renderCell(1)}
              {renderCell(2)}
            </div>
            <div className={styles.row}>
              {renderCell(3)}
              {renderCell(4)}
              {renderCell(5)}
            </div>
            <div className={styles.row}>
              {renderCell(6)}
              {renderCell(7)}
              {renderCell(8)}
            </div>
          </div>
          {gameState === 0 && (
            <button className={styles.button} onClick={startGame}>
              Start Game (0.001 cBTC)
            </button>
          )}
          {gameState === 2 && (
            <button className={styles.button} onClick={startGame}>
              Play Again (0.001 cBTC)
            </button>
          )}
        </div>
      )}
    </main>
  );
}
