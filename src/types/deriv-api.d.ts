declare module '@deriv/deriv-api' {
  export default class DerivAPI {
    constructor(options: { app_id: string | number; endpoint?: string });
    
    basic: Promise<any>;
    
    authorize(token: string): Promise<any>;
    
    balance(): Promise<any>;
    
    subscribe(request: any): Promise<any>;
    
    ticks_history(request: any): Promise<any>;
    
    proposal(request: any): Promise<any>;
    
    buy(request: any): Promise<any>;
    
    sell(request: any): Promise<any>;
    
    portfolio(request: any): Promise<any>;
    
    statement(request: any): Promise<any>;
  }
}
