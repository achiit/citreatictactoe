// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

contract TicTacToeGame {
    // Game state variables
    uint256 public constant GAME_COST = 0.001 ether;
    uint256 public constant WINNING_REWARD = 0.002 ether;
    
    enum GameState { INACTIVE, ACTIVE, FINISHED }
    enum Player { NONE, PLAYER, COMPUTER }
    
    struct Game {
        address player;
        GameState state;
        Player[9] board;
        bool playerWon;
    }
    
    mapping(address => Game) public games;
    mapping(address => uint256) public playerWinnings;
    
    event GameStarted(address indexed player);
    event MoveMade(address indexed player, uint256 position, bool isPlayer);
    event GameEnded(address indexed player, bool playerWon);
    
    // Errors
    error InvalidMove();
    error GameNotActive();
    error InsufficientPayment();
    error PaymentFailed();
    error NoWinningsToWithdraw();
    
    constructor() {}
    
    // Start a new game
    function startGame() external payable {
        if(msg.value < GAME_COST) {
            revert InsufficientPayment();
        }
        
        // Reset game state
        Game storage game = games[msg.sender];
        game.player = msg.sender;
        game.state = GameState.ACTIVE;
        game.playerWon = false;
        
        // Clear the board
        for(uint i = 0; i < 9; i++) {
            game.board[i] = Player.NONE;
        }
        
        emit GameStarted(msg.sender);
    }
    
    // Make a move
    function makeMove(uint256 position) external {
        Game storage game = games[msg.sender];
        
        if(game.state != GameState.ACTIVE) {
            revert GameNotActive();
        }
        if(position >= 9 || game.board[position] != Player.NONE) {
            revert InvalidMove();
        }
        
        // Player move
        game.board[position] = Player.PLAYER;
        emit MoveMade(msg.sender, position, true);
        
        // Check if player won
        if(checkWinner(game.board, Player.PLAYER)) {
            endGame(true);
            return;
        }
        
        // Check for draw
        if(isBoardFull(game.board)) {
            endGame(false);
            return;
        }
        
        // Computer move
        uint256 computerMove = makeComputerMove(game.board);
        game.board[computerMove] = Player.COMPUTER;
        emit MoveMade(msg.sender, computerMove, false);
        
        // Check if computer won
        if(checkWinner(game.board, Player.COMPUTER)) {
            endGame(false);
            return;
        }
        
        // Check for draw again
        if(isBoardFull(game.board)) {
            endGame(false);
        }
    }
    
    // Computer move logic
    function makeComputerMove(Player[9] memory board) internal pure returns (uint256) {
        // Try to win
        uint256 winningMove = findWinningMove(board, Player.COMPUTER);
        if(winningMove < 9) return winningMove;
        
        // Block player from winning
        uint256 blockingMove = findWinningMove(board, Player.PLAYER);
        if(blockingMove < 9) return blockingMove;
        
        // Take center if available
        if(board[4] == Player.NONE) return 4;
        
        // Take corners
        uint256[4] memory corners = [uint256(0), 2, 6, 8];
        for(uint256 i = 0; i < 4; i++) {
            if(board[corners[i]] == Player.NONE) {
                return corners[i];
            }
        }
        
        // Take any available space
        for(uint256 i = 0; i < 9; i++) {
            if(board[i] == Player.NONE) {
                return i;
            }
        }
        
        return 0; // Should never reach here
    }
    
    // Find winning move for a player
    function findWinningMove(Player[9] memory board, Player player) internal pure returns (uint256) {
        // Check all possible winning combinations
        uint256[3][8] memory lines = [
            [uint256(0), 1, 2], // Rows
            [uint256(3), 4, 5],
            [uint256(6), 7, 8],
            [uint256(0), 3, 6], // Columns
            [uint256(1), 4, 7],
            [uint256(2), 5, 8],
            [uint256(0), 4, 8], // Diagonals
            [uint256(2), 4, 6]
        ];
        
        for(uint256 i = 0; i < 8; i++) {
            uint256 count = 0;
            uint256 emptyPos = 9;
            
            for(uint256 j = 0; j < 3; j++) {
                if(board[lines[i][j]] == player) {
                    count++;
                } else if(board[lines[i][j]] == Player.NONE) {
                    emptyPos = lines[i][j];
                }
            }
            
            if(count == 2 && emptyPos < 9) {
                return emptyPos;
            }
        }
        
        return 9; // No winning move found
    }
    
    // Check for winner
    function checkWinner(Player[9] memory board, Player player) internal pure returns (bool) {
        // Check rows
        for(uint256 i = 0; i < 9; i += 3) {
            if(board[i] == player && board[i+1] == player && board[i+2] == player) {
                return true;
            }
        }
        
        // Check columns
        for(uint256 i = 0; i < 3; i++) {
            if(board[i] == player && board[i+3] == player && board[i+6] == player) {
                return true;
            }
        }
        
        // Check diagonals
        if(board[0] == player && board[4] == player && board[8] == player) {
            return true;
        }
        if(board[2] == player && board[4] == player && board[6] == player) {
            return true;
        }
        
        return false;
    }
    
    // Check if board is full
    function isBoardFull(Player[9] memory board) internal pure returns (bool) {
        for(uint256 i = 0; i < 9; i++) {
            if(board[i] == Player.NONE) {
                return false;
            }
        }
        return true;
    }
    
    // End game and handle rewards
    function endGame(bool playerWon) internal {
        Game storage game = games[msg.sender];
        game.state = GameState.FINISHED;
        game.playerWon = playerWon;
        
        if(playerWon) {
            playerWinnings[msg.sender] += WINNING_REWARD;
        }
        
        emit GameEnded(msg.sender, playerWon);
    }
    
    // Withdraw winnings
    function withdrawWinnings() external {
        uint256 winnings = playerWinnings[msg.sender];
        if(winnings == 0) {
            revert NoWinningsToWithdraw();
        }
        
        playerWinnings[msg.sender] = 0;
        
        (bool sent, ) = payable(msg.sender).call{value: winnings}("");
        if(!sent) {
            revert PaymentFailed();
        }
    }
    
    // View functions
    function getBoard() external view returns (Player[9] memory) {
        return games[msg.sender].board;
    }
    
    function getGameState() external view returns (GameState) {
        return games[msg.sender].state;
    }
    
    function getWinnings() external view returns (uint256) {
        return playerWinnings[msg.sender];
    }
    
    // Receive function to accept payments
    receive() external payable {}
}
