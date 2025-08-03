
import React, { useState, useEffect, useRef, useCallback } from 'react';

// --- CONSTANTS ---
const BOARD_SIZE = 20;
const INITIAL_SPEED = 200; // ms
const MIN_SPEED = 60; // ms
const SPEED_INCREMENT = 5; // ms

// --- TYPES ---
type Coordinates = {
  x: number;
  y: number;
};

type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

// --- HELPER HOOK ---
const useInterval = (callback: () => void, delay: number | null) => {
  const savedCallback = useRef<() => void>();

  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  useEffect(() => {
    const tick = () => {
      if (savedCallback.current) {
        savedCallback.current();
      }
    };
    if (delay !== null) {
      const id = setInterval(tick, delay);
      return () => clearInterval(id);
    }
  }, [delay]);
};

// --- HELPER FUNCTIONS ---
const getRandomCoordinates = (snakeBody: Coordinates[] = []): Coordinates => {
  let newFoodPosition: Coordinates;
  do {
    newFoodPosition = {
      x: Math.floor(Math.random() * BOARD_SIZE),
      y: Math.floor(Math.random() * BOARD_SIZE),
    };
  } while (snakeBody.some(segment => segment.x === newFoodPosition.x && segment.y === newFoodPosition.y));
  
  return newFoodPosition;
};

const App: React.FC = () => {
  // --- STATE ---
  const [snake, setSnake] = useState<Coordinates[]>([{ x: 10, y: 10 }]);
  const [food, setFood] = useState<Coordinates>(getRandomCoordinates(snake));
  const [direction, setDirection] = useState<Direction>('RIGHT');
  const [speed, setSpeed] = useState<number | null>(null);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(() => {
    const savedHighScore = localStorage.getItem('snakeHighScore');
    return savedHighScore ? parseInt(savedHighScore, 10) : 0;
  });

  // --- GAME LOGIC ---
  const startGame = useCallback(() => {
    setSnake([{ x: 10, y: 10 }]);
    setFood(getRandomCoordinates([{ x: 10, y: 10 }]));
    setDirection('RIGHT');
    setScore(0);
    setIsGameOver(false);
    setSpeed(INITIAL_SPEED);
  }, []);

  const handleGameOver = useCallback(() => {
    setSpeed(null);
    setIsGameOver(true);
    if (score > highScore) {
      setHighScore(score);
      localStorage.setItem('snakeHighScore', score.toString());
    }
  }, [score, highScore]);

  const gameLoop = useCallback(() => {
    const newSnake = [...snake];
    const head = { ...newSnake[0] };

    switch (direction) {
      case 'UP':
        head.y -= 1;
        break;
      case 'DOWN':
        head.y += 1;
        break;
      case 'LEFT': // Move left on screen (RTL grid means increasing x)
        head.x += 1;
        break;
      case 'RIGHT': // Move right on screen (RTL grid means decreasing x)
        head.x -= 1;
        break;
    }

    // Wall collision
    if (head.x < 0 || head.x >= BOARD_SIZE || head.y < 0 || head.y >= BOARD_SIZE) {
      handleGameOver();
      return;
    }

    // Self collision
    for (const segment of newSnake) {
      if (segment.x === head.x && segment.y === head.y) {
        handleGameOver();
        return;
      }
    }

    newSnake.unshift(head);

    // Food consumption
    if (head.x === food.x && head.y === food.y) {
      setScore(prevScore => prevScore + 1);
      setFood(getRandomCoordinates(newSnake));
      setSpeed(prevSpeed => Math.max(MIN_SPEED, (prevSpeed || INITIAL_SPEED) - SPEED_INCREMENT));
    } else {
      newSnake.pop();
    }

    setSnake(newSnake);
  }, [snake, direction, food, handleGameOver]);

  // --- EFFECTS ---
  useEffect(() => {
    startGame();
  }, [startGame]);

  useInterval(gameLoop, speed);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      let newDirection: Direction | null = null;
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
          if (direction !== 'DOWN') newDirection = 'UP';
          break;
        case 'ArrowDown':
        case 's':
          if (direction !== 'UP') newDirection = 'DOWN';
          break;
        case 'ArrowLeft':
        case 'a':
          if (direction !== 'RIGHT') newDirection = 'LEFT';
          break;
        case 'ArrowRight':
        case 'd':
          if (direction !== 'LEFT') newDirection = 'RIGHT';
          break;
      }

      if (newDirection) {
        setDirection(newDirection);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [direction]);

  // --- RENDERING ---
  const renderBoard = () => {
    const cells = [];
    for (let row = 0; row < BOARD_SIZE; row++) {
      for (let col = 0; col < BOARD_SIZE; col++) {
        const isSnake = snake.some(segment => segment.x === col && segment.y === row);
        const isFood = food.x === col && food.y === row;
        const isHead = snake[0].x === col && snake[0].y === row;
        
        let cellClass = 'bg-slate-800/50';
        if (isSnake) {
          cellClass = isHead ? 'bg-emerald-400 rounded-md' : 'bg-emerald-500 rounded-md';
        }
        if (isFood) {
          cellClass = 'bg-red-500 rounded-full scale-90';
        }
        cells.push(<div key={`${row}-${col}`} className={`transition-colors duration-100 ${cellClass}`}></div>);
      }
    }
    return cells;
  };

  return (
    <div className="font-cairo flex flex-col items-center justify-center min-h-screen bg-slate-900 p-4 sm:p-6">
      <div className="w-full max-w-lg lg:max-w-xl xl:max-w-2xl">
        <header className="flex justify-between items-center mb-4 text-slate-300">
            <h1 className="text-3xl sm:text-4xl font-black text-emerald-400 tracking-wider">لعبة الثعبان</h1>
            <div className="text-right">
                <p className="text-lg">النتيجة: <span className="font-bold text-white">{score}</span></p>
                <p className="text-sm">أعلى نتيجة: <span className="font-bold text-white">{highScore}</span></p>
            </div>
        </header>
        
        <main className="relative aspect-square w-full shadow-2xl shadow-black/50 rounded-xl overflow-hidden border-4 border-slate-700">
          <div 
            className="grid gap-px p-1 bg-slate-900 w-full h-full"
            style={{
              gridTemplateColumns: `repeat(${BOARD_SIZE}, 1fr)`,
              gridTemplateRows: `repeat(${BOARD_SIZE}, 1fr)`,
            }}
          >
            {renderBoard()}
          </div>
          
          {isGameOver && (
            <div className="absolute inset-0 bg-black/70 backdrop-blur-sm flex flex-col justify-center items-center text-center p-4">
                <h2 className="text-5xl font-black text-red-500 mb-2">انتهت اللعبة</h2>
                <p className="text-xl text-slate-200 mb-6">نتيجتك النهائية: {score}</p>
                <button 
                    onClick={startGame}
                    className="bg-emerald-500 text-white font-bold py-3 px-8 rounded-lg text-lg hover:bg-emerald-400 focus:outline-none focus:ring-4 focus:ring-emerald-300/50 transition-all duration-200 transform hover:scale-105"
                >
                    العب مجدداً
                </button>
            </div>
          )}
        </main>
        <footer className="text-center text-slate-500 mt-4 text-sm">
            استخدم مفاتيح الأسهم أو WASD للتحكم
        </footer>
      </div>
    </div>
  );
};

export default App;
