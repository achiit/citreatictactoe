interface Window {
  ethereum: {
    isMetaMask?: boolean;
    selectedAddress?: string;
    request: (request: { method: string; params?: any[] }) => Promise<any>;
    on?: (eventName: string, handler: (...args: any[]) => void) => void;
    removeListener?: (eventName: string, handler: (...args: any[]) => void) => void;
    providers?: any[];
    _state?: {
      accounts?: string[];
      isConnected?: boolean;
      isUnlocked?: boolean;
      networkVersion?: string;
    };
  };
}

interface ExternalProvider {
  isMetaMask?: boolean;
  selectedAddress?: string;
  request: (request: { method: string; params?: any[] }) => Promise<any>;
  on?: (eventName: string, handler: (...args: any[]) => void) => void;
  removeListener?: (eventName: string, handler: (...args: any[]) => void) => void;
  providers?: any[];
  _state?: {
    accounts?: string[];
    isConnected?: boolean;
    isUnlocked?: boolean;
    networkVersion?: string;
  };
}
