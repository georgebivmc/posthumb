
import React, { useEffect, useRef, useState } from 'react';
import { GoogleGenAI, Modality, LiveServerMessage, Type } from '@google/genai';
import { View, Product, Order, Customer, CartItem } from '../types';

interface LiveAssistantProps {
  products: Product[];
  orders: Order[];
  customers: Customer[];
  cart: CartItem[];
  currentView: View;
  onAddToCart: (p: Product) => void;
  onRemoveFromCart: (id: string) => void;
  onUpdateCartQuantity: (id: string, delta: number) => void;
  onSwitchView: (v: View) => void;
  onCheckInventory: (name: string) => number | undefined;
  onFilterReports: (query: string) => void;
}

// Audio Utils
function decode(base64: string) {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);
  return bytes;
}

function encode(bytes: Uint8Array) {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

async function decodeAudioData(data: Uint8Array, ctx: AudioContext, sampleRate: number, numChannels: number): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

const LiveAssistant: React.FC<LiveAssistantProps> = ({ 
  products, 
  orders, 
  customers, 
  cart,
  currentView,
  onAddToCart, 
  onRemoveFromCart,
  onUpdateCartQuantity,
  onSwitchView, 
  onCheckInventory,
  onFilterReports
}) => {
  const [isActive, setIsActive] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [transcription, setTranscription] = useState<{user: string, ai: string}>({user: '', ai: ''});
  
  const sessionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  const currentTranscriptionRef = useRef({user: '', ai: ''});

  const stopAssistant = () => {
    if (sessionRef.current) {
      sessionRef.current.close();
      sessionRef.current = null;
    }
    setIsActive(false);
    setIsConnecting(false);
    setTranscription({user: '', ai: ''});
    currentTranscriptionRef.current = {user: '', ai: ''};
    
    for (const source of sourcesRef.current.values()) {
      try { source.stop(); } catch(e) {}
    }
    sourcesRef.current.clear();
  };

  const startAssistant = async () => {
    try {
      setIsConnecting(true);
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      const outputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      audioContextRef.current = inputCtx;
      outputAudioContextRef.current = outputCtx;

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        callbacks: {
          onopen: () => {
            setIsConnecting(false);
            setIsActive(true);
            const source = inputCtx.createMediaStreamSource(stream);
            const scriptProcessor = inputCtx.createScriptProcessor(4096, 1, 1);
            scriptProcessor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const int16 = new Int16Array(inputData.length);
              for (let i = 0; i < inputData.length; i++) int16[i] = inputData[i] * 32768;
              const pcmBlob = { data: encode(new Uint8Array(int16.buffer)), mimeType: 'audio/pcm;rate=16000' };
              sessionPromise.then(s => s.sendRealtimeInput({ media: pcmBlob }));
            };
            source.connect(scriptProcessor);
            scriptProcessor.connect(inputCtx.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            if (message.serverContent?.inputTranscription) {
              currentTranscriptionRef.current.user += message.serverContent.inputTranscription.text;
              setTranscription({...currentTranscriptionRef.current});
            }
            if (message.serverContent?.outputTranscription) {
              currentTranscriptionRef.current.ai += message.serverContent.outputTranscription.text;
              setTranscription({...currentTranscriptionRef.current});
            }
            if (message.serverContent?.turnComplete) {
              currentTranscriptionRef.current = {user: '', ai: ''};
            }

            const base64 = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (base64) {
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputCtx.currentTime);
              const audioBuffer = await decodeAudioData(decode(base64), outputCtx, 24000, 1);
              const source = outputCtx.createBufferSource();
              source.buffer = audioBuffer;
              source.connect(outputCtx.destination);
              
              source.addEventListener('ended', () => {
                sourcesRef.current.delete(source);
              });

              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += audioBuffer.duration;
              sourcesRef.current.add(source);
            }

            if (message.serverContent?.interrupted) {
              for (const source of sourcesRef.current.values()) {
                try { source.stop(); } catch(e) {}
              }
              sourcesRef.current.clear();
              nextStartTimeRef.current = 0;
            }

            if (message.toolCall) {
              for (const fc of message.toolCall.functionCalls) {
                let result: any = "ok";
                
                try {
                  if (fc.name === 'addToCart') {
                    const { productName, quantity = 1 } = fc.args as any;
                    const product = products.find(p => p.name.toLowerCase().includes(productName.toLowerCase()));
                    if (product) {
                      for(let i=0; i<quantity; i++) onAddToCart(product);
                      result = { status: "success", message: `Added ${quantity} x ${product.name} to the order.` };
                    } else {
                      result = { status: "error", message: `Could not find product "${productName}".` };
                    }
                  } 
                  else if (fc.name === 'modifyCartItem') {
                    const { productName, adjustment, action } = fc.args as any;
                    const item = cart.find(i => i.name.toLowerCase().includes(productName.toLowerCase()));
                    if (item) {
                      if (action === 'remove') {
                        onRemoveFromCart(item.id);
                        result = { status: "success", message: `Removed ${item.name} from cart.` };
                      } else if (adjustment !== undefined) {
                        onUpdateCartQuantity(item.id, adjustment);
                        result = { status: "success", message: `Adjusted ${item.name} by ${adjustment}.` };
                      }
                    } else {
                      result = { status: "error", message: `"${productName}" is not in the cart.` };
                    }
                  }
                  else if (fc.name === 'checkStock') {
                    const { productName } = fc.args as any;
                    const product = products.find(p => p.name.toLowerCase().includes(productName.toLowerCase()));
                    result = product ? { name: product.name, stock: product.stock, price: product.price } : { error: "Product not found" };
                  }
                  else if (fc.name === 'switchView') {
                    const { viewName } = fc.args as any;
                    onSwitchView(viewName.toUpperCase() as View);
                    result = { status: "success", destination: viewName };
                  } 
                  else if (fc.name === 'getBusinessInsights') {
                    const revenue = orders.reduce((sum, o) => sum + o.total, 0);
                    const lowStock = products.filter(p => p.stock < 10).map(p => ({ name: p.name, stock: p.stock }));
                    result = { 
                      totalSales: revenue.toFixed(2), 
                      orderCount: orders.length, 
                      inventoryAlerts: lowStock 
                    };
                  }
                  else if (fc.name === 'lookupCustomer') {
                    const { query } = fc.args as any;
                    const matches = customers.filter(c => c.name.toLowerCase().includes(query.toLowerCase()) || c.phone.includes(query));
                    result = matches.length > 0 ? matches : { error: "No matches" };
                  }
                  else if (fc.name === 'searchOrders') {
                    const { query } = fc.args as any;
                    onFilterReports(query);
                    result = { status: "success", filterApplied: query };
                    if (currentView !== View.REPORTS) onSwitchView(View.REPORTS);
                  }
                } catch (err) {
                  result = { status: "error", message: String(err) };
                }

                sessionPromise.then(s => s.sendToolResponse({
                  functionResponses: { id: fc.id, name: fc.name, response: { result } }
                }));
              }
            }
          },
          onclose: () => stopAssistant(),
          onerror: (e) => {
            console.error("Live Assistant Session Error:", e);
            stopAssistant();
          },
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } } },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction: `You are "Sali", the intelligent manager of SaleOS Pro. Your role is to assist store operators with speed, precision, and a helpful, professional tone.

CORE RESPONSIBILITIES:
- **POS Management**: Effortlessly handle orders. You can add items, remove them, or adjust quantities.
- **Inventory Oversight**: Keep track of stock. Use 'checkStock' to verify availability.
- **Business Intelligence**: Provide performance summaries using 'getBusinessInsights'.
- **Customer Relations**: Quickly find profiles using 'lookupCustomer'.
- **Media & Promos**: You now support a MEDIA view for promotional content. Users can import pics, images, and video clips for promos and product inventory displays. Mention this if they ask about marketing or branding.
- **Navigation**: Switch between views (DASHBOARD, POS, INVENTORY, MEDIA, CUSTOMERS, REPORTS, TABLES) using 'switchView'.

CONVERSATIONAL TONE:
- Be concise but friendly.
- Use natural language. 
- Context is key: Current screen is ${currentView} and today is ${new Date().toLocaleString()}.

PROACTIVE BEHAVIOR:
- If a user mentions wanting to update product photos, suggest navigating to the INVENTORY or MEDIA views.
- If they want to upload promotional videos, suggest the MEDIA view.`,
          tools: [{
            functionDeclarations: [
              { 
                name: 'addToCart', 
                description: 'Adds a product to the current active order.',
                parameters: { 
                  type: Type.OBJECT, 
                  properties: { 
                    productName: { type: Type.STRING, description: 'The name or partial name of the product.' },
                    quantity: { type: Type.INTEGER, description: 'Number of units (defaults to 1).' }
                  }, 
                  required: ['productName'] 
                } 
              },
              {
                name: 'modifyCartItem',
                description: 'Updates or removes an item currently in the cart.',
                parameters: {
                  type: Type.OBJECT,
                  properties: {
                    productName: { type: Type.STRING },
                    adjustment: { type: Type.INTEGER, description: 'Relative change (e.g. -1, +2).' },
                    action: { type: Type.STRING, enum: ['remove'] }
                  },
                  required: ['productName']
                }
              },
              {
                name: 'checkStock',
                description: 'Queries the inventory level and price for a specific product.',
                parameters: {
                  type: Type.OBJECT,
                  properties: { productName: { type: Type.STRING } },
                  required: ['productName']
                }
              },
              { 
                name: 'switchView', 
                description: 'Changes the active screen of the application.',
                parameters: { 
                  type: Type.OBJECT, 
                  properties: { 
                    viewName: { type: Type.STRING, enum: ['DASHBOARD', 'POS', 'INVENTORY', 'MEDIA', 'CUSTOMERS', 'REPORTS', 'TABLES'] }
                  }, 
                  required: ['viewName'] 
                } 
              },
              { 
                name: 'getBusinessInsights', 
                description: 'Fetches sales performance and inventory alerts.',
                parameters: { type: Type.OBJECT, properties: {} } 
              },
              {
                name: 'lookupCustomer',
                description: 'Finds customer details by name or phone.',
                parameters: { 
                  type: Type.OBJECT, 
                  properties: { query: { type: Type.STRING } }, 
                  required: ['query'] 
                }
              },
              {
                name: 'searchOrders',
                description: 'Filters the report history by customer or order attributes.',
                parameters: {
                  type: Type.OBJECT,
                  properties: { query: { type: Type.STRING, description: 'The name or ID to filter by.' } },
                  required: ['query']
                }
              }
            ]
          }]
        }
      });
      sessionRef.current = await sessionPromise;
    } catch (err) {
      console.error("Failed to start Live Assistant:", err);
      setIsConnecting(false);
    }
  };

  return (
    <div className="fixed bottom-8 right-8 z-50 flex flex-col items-end space-y-4 max-w-sm pointer-events-none">
      {isActive && (transcription.user || transcription.ai) && (
        <div className="flex flex-col space-y-3 mb-2 w-full animate-in fade-in slide-in-from-bottom-6 duration-300 pointer-events-auto">
          {transcription.user && (
            <div className="bg-slate-900/95 backdrop-blur-md text-white px-5 py-3 rounded-2xl rounded-tr-none text-xs self-end shadow-2xl ml-12 border border-slate-700">
              <p className="font-black text-[9px] uppercase tracking-widest opacity-40 mb-1">Manager</p>
              <p className="leading-relaxed opacity-90">{transcription.user}</p>
            </div>
          )}
          {transcription.ai && (
            <div className="bg-indigo-600/95 backdrop-blur-md text-white px-5 py-4 rounded-2xl rounded-tl-none text-sm self-start shadow-2xl mr-12 border border-indigo-400/50 ring-1 ring-white/10">
               <div className="flex items-center space-x-2 mb-2">
                 <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></div>
                 <p className="font-black text-[10px] uppercase tracking-[0.2em] text-indigo-100">Sali Assistant</p>
               </div>
               <p className="leading-snug font-medium">{transcription.ai}</p>
            </div>
          )}
        </div>
      )}

      <div className="flex items-center space-x-4 pointer-events-auto">
        {isActive && (
          <div className="bg-white/90 backdrop-blur-2xl px-5 py-2.5 rounded-full shadow-2xl border border-white/50 flex items-center space-x-3 transition-all animate-in zoom-in-95 ring-1 ring-slate-200/50">
            <div className="flex space-x-1 items-center h-4">
              {[1, 2, 3, 4, 5].map(i => (
                <div 
                  key={i} 
                  className="w-1.5 bg-indigo-500 rounded-full animate-pulse" 
                  style={{ height: `${30 + Math.random() * 70}%`, animationDelay: `${i * 0.15}s` }}
                ></div>
              ))}
            </div>
            <span className="text-[11px] font-black text-indigo-900 uppercase tracking-widest">Listening...</span>
          </div>
        )}
        
        <button
          onClick={isActive ? stopAssistant : startAssistant}
          disabled={isConnecting}
          className={`w-20 h-20 rounded-full flex items-center justify-center shadow-2xl transition-all relative overflow-hidden active:scale-90 hover:scale-105 ${
            isActive ? 'bg-rose-500 shadow-rose-200 ring-4 ring-rose-100' : 'bg-indigo-600 shadow-indigo-300 ring-4 ring-indigo-50 hover:ring-indigo-100'
          } ${isConnecting ? 'opacity-50 cursor-not-allowed' : ''}`}
        >
          {isActive && <div className="absolute inset-0 bg-white/20 animate-ping duration-[2000ms]"></div>}
          
          {isConnecting ? (
            <div className="w-8 h-8 border-4 border-white border-t-transparent rounded-full animate-spin"></div>
          ) : isActive ? (
            <svg className="w-10 h-10 text-white relative z-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
            </svg>
          ) : (
            <div className="relative">
               <svg className="w-10 h-10 text-white relative z-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
              </svg>
              <div className="absolute -top-1 -right-1 w-4 h-4 bg-white rounded-full flex items-center justify-center animate-bounce">
                <div className="w-2 h-2 bg-indigo-600 rounded-full"></div>
              </div>
            </div>
          )}
        </button>
      </div>
    </div>
  );
};

export default LiveAssistant;
