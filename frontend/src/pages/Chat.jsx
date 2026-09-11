import { useState, useEffect, useRef, useMemo } from 'react';
import api from '../api/axiosClient';
import toast from 'react-hot-toast';
import { 
  Send, 
  FileText, 
  CheckCircle, 
  ExternalLink, 
  MessageSquare, 
  Plus, 
  X, 
  CreditCard, 
  Copy, 
  ShieldCheck, 
  Clock, 
  AlertCircle,
  RefreshCw,
  DollarSign
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

export const Chat = () => {
  const { user } = useAuthStore();
  const [targetUserPhone, setTargetUserPhone] = useState('');
  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [myChats, setMyChats] = useState([]);
  const [showNewChat, setShowNewChat] = useState(false);

  // Invoice Creation Modal
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [invAmount, setInvAmount] = useState('');
  const [invDesc, setInvDesc] = useState('');
  const [invDueDate, setInvDueDate] = useState('');
  const [isCreatingInvoice, setIsCreatingInvoice] = useState(false);

  // Cash Payment Modal
  const [showCashModal, setShowCashModal] = useState(false);
  const [selectedCashInvoice, setSelectedCashInvoice] = useState(null);
  const [cashPassword, setCashPassword] = useState('');
  const [isSubmittingCash, setIsSubmittingCash] = useState(false);

  // Payment Audit Modal State
  const [auditInvoice, setAuditInvoice] = useState(null);
  const [auditDetails, setAuditDetails] = useState(null);
  const [isLoadingAudit, setIsLoadingAudit] = useState(false);

  const messagesEndRef = useRef(null);
  const stompClientRef = useRef(null);

  const handleCashPayment = async (e) => {
    e.preventDefault();
    if (!selectedCashInvoice?.id || !cashPassword) {
      toast.error('Password is required to authorize cash payment');
      return;
    }
    setIsSubmittingCash(true);
    try {
      await api.post(`/payments/${selectedCashInvoice.id}/manual-pay`, {
        password: cashPassword
      });
      toast.success('Invoice marked as Paid via Cash!');
      setShowCashModal(false);
      setCashPassword('');
      setSelectedCashInvoice(null);
      if (activeConv?.id) fetchMessages(activeConv.id);
    } catch (err) {
      toast.error(err.response?.data || 'Manual authorization failed. Check password.');
    } finally {
      setIsSubmittingCash(false);
    }
  };

  const handleCreateInvoice = async (e) => {
    e.preventDefault();
    const buyerPhone = activeConv?.targetUserPhone || messages.find(m => m.sender?.id !== user?.id)?.sender?.phone;

    if (!buyerPhone) {
      toast.error("Could not determine buyer's phone number for this chat");
      return;
    }
    if (!invAmount || parseFloat(invAmount) <= 0) {
      toast.error("Please enter a valid amount");
      return;
    }

    setIsCreatingInvoice(true);
    try {
      await api.post('/invoices', {
        buyerPhone: buyerPhone,
        amount: parseFloat(invAmount),
        description: invDesc.trim() || `Invoice for ${otherParticipantName || 'Buyer'}`,
        dueDate: invDueDate || new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0]
      });
      toast.success('Invoice & Payment link sent to chat!');
      setShowInvoiceModal(false);
      setInvAmount('');
      setInvDesc('');
      setInvDueDate('');
      if (activeConv?.id) fetchMessages(activeConv.id);
    } catch (err) {
      toast.error(err.response?.data || 'Failed to create invoice');
    } finally {
      setIsCreatingInvoice(false);
    }
  };

  const fetchAuditDetails = async (invoiceId) => {
    if (!invoiceId) return;
    setIsLoadingAudit(true);
    try {
      const { data } = await api.get(`/payments/invoice/${invoiceId}`);
      setAuditDetails(data);
    } catch (err) {
      toast.error('Could not load payment audit details');
    } finally {
      setIsLoadingAudit(false);
    }
  };

  const openPaymentAudit = (invoice) => {
    setAuditInvoice(invoice);
    fetchAuditDetails(invoice?.id);
  };

  useEffect(() => {
    fetchMyChats();
  }, []);

  const fetchMyChats = async () => {
    try {
      const { data } = await api.get('/chat/conversations');
      setMyChats(data);
    } catch (e) { }
  };

  const startConversation = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/chat/conversation', { phone: targetUserPhone });
      setActiveConv(data);
      setShowNewChat(false);
      setTargetUserPhone('');
      fetchMessages(data.id);
      fetchMyChats(); // Refresh sidebar
      toast.success('Joined secure channel');
    } catch (error) {
      toast.error('Could not start conversation');
    }
  };

  const fetchMessages = async (convId) => {
    try {
      const { data } = await api.get(`/chat/messages/${convId}`);
      setMessages(data);
    } catch (error) {}
  };

  // Real-time WebSocket (STOMP) subscription
  useEffect(() => {
    if (!activeConv) return;

    fetchMessages(activeConv.id);

    const client = new Client({
      webSocketFactory: () => new SockJS('http://localhost:8080/ws'),
      reconnectDelay: 5000,
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000,
      onConnect: () => {
        client.subscribe(`/topic/conversation/${activeConv.id}`, (message) => {
          if (message.body) {
            const incomingMsg = JSON.parse(message.body);
            setMessages((prevMessages) => {
              if (prevMessages.some(m => m.id === incomingMsg.id)) {
                return prevMessages;
              }
              return [...prevMessages, incomingMsg];
            });

            if (incomingMsg.sender?.id !== user?.id) {
              if (incomingMsg.messageType === 'TEXT') toast.success(`New message from ${incomingMsg.sender?.name}`);
              if (incomingMsg.messageType === 'INVOICE') toast(`New Invoice Received!`, { icon: '🧾' });
              if (incomingMsg.messageType === 'PAYMENT_LINK') toast(`Payment Link Available!`, { icon: '💳' });
              if (incomingMsg.messageType === 'PAYMENT_CONFIRMATION') toast.success(`Payment verified and received!`);
            }
          }
        });
      },
      onStompError: (frame) => {
        console.error('STOMP Broker error: ', frame.headers['message']);
      }
    });

    client.activate();
    stompClientRef.current = client;

    return () => {
      if (stompClientRef.current) {
        stompClientRef.current.deactivate();
      }
    };
  }, [activeConv]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    try {
      await api.post('/chat/message', {
        conversationId: activeConv.id,
        messageType: 'TEXT',
        content: text,
        invoiceId: null
      });
      setText('');
    } catch (error) {
      toast.error('Message failed');
    }
  };

  const otherParticipantName = messages.find(m => m.sender?.id !== user?.id)?.sender?.name || activeConv?.targetUserName;

  // Deduplicate PAYMENT_CONFIRMATION messages by invoice ID so duplicate backend/websocket events don't stack cards
  const displayMessages = useMemo(() => {
    const seenPaymentConfirmationInvoices = new Set();
    const result = [];

    for (let i = messages.length - 1; i >= 0; i--) {
      const msg = messages[i];
      if (msg.messageType === 'PAYMENT_CONFIRMATION') {
        const invId = msg.invoice?.id;
        if (invId) {
          if (seenPaymentConfirmationInvoices.has(invId)) {
            continue; // Skip duplicate payment confirmation cards for the same invoice
          }
          seenPaymentConfirmationInvoices.add(invId);
        }
      }
      result.unshift(msg);
    }
    return result;
  }, [messages]);

  const getStatusBadge = (status) => {
    switch (status?.toUpperCase()) {
      case 'PAID':
      case 'SUCCESS':
        return {
          bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          text: 'PAID & VERIFIED',
          icon: <ShieldCheck size={14} className="text-emerald-600" />
        };
      case 'REFUNDED':
        return {
          bg: 'bg-purple-50 text-purple-700 border-purple-200',
          text: 'REFUNDED',
          icon: <RefreshCw size={14} className="text-purple-600" />
        };
      case 'FAILED':
        return {
          bg: 'bg-rose-50 text-rose-700 border-rose-200',
          text: 'FAILED',
          icon: <AlertCircle size={14} className="text-rose-600" />
        };
      case 'PENDING':
      default:
        return {
          bg: 'bg-amber-50 text-amber-700 border-amber-200',
          text: 'AWAITING PAYMENT',
          icon: <Clock size={14} className="text-amber-600" />
        };
    }
  };

  return (
    <div className="h-[calc(100vh-8rem)] flex shadow-sm rounded-2xl overflow-hidden border border-slate-200">
      
      {/* Sidebar contact list */}
      <div className="w-80 bg-white border-r border-slate-200 flex flex-col relative">
        <div className="p-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
          <h3 className="font-bold text-slate-800">Messages</h3>
          <button onClick={() => setShowNewChat(!showNewChat)} className="bg-slate-200 hover:bg-slate-300 p-2 rounded-full transition-colors">
            {showNewChat ? <X size={16} className="text-slate-700" /> : <Plus size={16} className="text-slate-700" />}
          </button>
        </div>

        {showNewChat && (
          <div className="p-4 bg-white border-b border-slate-100 absolute w-full top-16 z-20 shadow-md">
            <h4 className="text-sm font-bold text-slate-700 mb-2">New Secure Chat</h4>
            <form onSubmit={startConversation} className="flex gap-2">
              <input 
                required
                value={targetUserPhone}
                onChange={e=>setTargetUserPhone(e.target.value)}
                placeholder="Target Phone No." 
                className="w-full text-xs font-mono px-3 py-2 border border-slate-200 rounded-lg outline-none focus:border-primary bg-slate-50"
              />
              <button type="submit" className="bg-primary text-white p-2 rounded-lg flex-shrink-0"><Send size={16}/></button>
            </form>
          </div>
        )}
        
        <div className="flex-1 overflow-y-auto">
          {myChats.length === 0 ? (
            <div className="p-6 text-center text-slate-400 text-sm mt-10">No recent chats. Click + to start!</div>
          ) : (
            myChats.map(chat => (
              <div 
                key={chat.id} 
                onClick={() => { setActiveConv(chat); fetchMessages(chat.id); }}
                className={`p-4 border-b border-slate-50 hover:bg-slate-50 cursor-pointer flex gap-3 transition-colors ${activeConv?.id === chat.id ? 'bg-indigo-50/50' : ''}`}
              >
                <div className="w-12 h-12 bg-gradient-to-tr from-indigo-100 to-indigo-50 text-indigo-600 rounded-full flex justify-center items-center font-bold text-lg flex-shrink-0">
                  {chat.targetUserName ? chat.targetUserName.charAt(0).toUpperCase() : '#'}
                </div>
                <div className="overflow-hidden">
                  <h4 className="font-bold text-slate-800 truncate">{chat.targetUserName || 'Unknown'}</h4>
                  <p className="text-xs text-slate-400 truncate mt-0.5">{chat.targetUserPhone || 'No phone data'}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 bg-[#EEF2F5] flex flex-col relative">
        {activeConv ? (
          <>
            <div className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 shadow-sm z-10 transition-all">
              <div className="font-bold text-slate-800 flex items-center gap-2">
                <div className="w-8 h-8 bg-indigo-100 text-indigo-600 rounded-full flex justify-center items-center font-bold">
                  {otherParticipantName ? otherParticipantName.charAt(0).toUpperCase() : '#'}
                </div>
                {otherParticipantName ? otherParticipantName : 'Secure Channel'}
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowInvoiceModal(true)}
                  className="bg-primary hover:bg-primary-hover text-white text-xs font-semibold px-3.5 py-2 rounded-xl flex items-center gap-1.5 transition-all shadow-md shadow-primary/20 active:scale-95"
                >
                  <FileText size={15} /> Create Invoice
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {displayMessages.map((msg, i) => {
                const isMe = msg.sender?.id === user?.id;

                // 1. INVOICE MESSAGE
                if (msg.messageType === 'INVOICE') {
                  const invStatus = msg.invoice?.status || 'PENDING';
                  const badge = getStatusBadge(invStatus);
                  return (
                    <div key={msg.id || i} className="flex justify-center my-6">
                      <div className="bg-white border-t-4 border-amber-500 shadow-md rounded-2xl p-5 max-w-sm w-full space-y-3 border border-slate-100">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                          <div className="flex items-center gap-2 text-amber-600 font-bold text-sm">
                            <FileText size={18} /> System Invoice
                          </div>
                          <span className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full border flex items-center gap-1 ${badge.bg}`}>
                            {badge.icon} {badge.text}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 font-medium">
                          {isMe ? `You generated an invoice.` : `${msg.sender?.name || 'Seller'} sent you an invoice.`}
                        </p>
                        {msg.invoice && (
                          <div className="bg-slate-50 p-3 rounded-xl flex items-center justify-between border border-slate-100">
                            <div>
                              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Amount Due</p>
                              <p className="text-xl font-black text-slate-800">₹{msg.invoice.amount}</p>
                            </div>
                            {msg.invoice.description && (
                              <p className="text-xs text-slate-500 max-w-[150px] truncate text-right font-medium">{msg.invoice.description}</p>
                            )}
                          </div>
                        )}
                        {msg.invoice && (
                          <button
                            type="button"
                            onClick={() => openPaymentAudit(msg.invoice)}
                            className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold py-2 rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                          >
                            <ShieldCheck size={14} className="text-indigo-600" /> View Status & Details
                          </button>
                        )}
                      </div>
                    </div>
                  );
                }

                // 2. PAYMENT LINK MESSAGE
                if (msg.messageType === 'PAYMENT_LINK') {
                   const url = msg.content.includes('https') ? 'https' + msg.content.split('https')[1] : msg.content;
                   const invStatus = msg.invoice?.status || (messages.some(m => m.messageType === 'PAYMENT_CONFIRMATION' && (msg.invoice?.id ? m.invoice?.id === msg.invoice?.id : true)) ? 'PAID' : 'PENDING');
                   const isPaid = invStatus === 'PAID' || invStatus === 'SUCCESS';
                   const badge = getStatusBadge(invStatus);

                   return (
                    <div key={msg.id || i} className={`flex ${isMe ? 'justify-end' : 'justify-start'} my-6`}>
                      {isMe ? (
                         <div className={`bg-white border ${isPaid ? 'border-emerald-200' : 'border-indigo-100'} shadow-md rounded-2xl p-5 max-w-sm w-full space-y-3 transition-all`}>
                           <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                             <div className={`flex items-center gap-2 ${isPaid ? 'text-emerald-600' : 'text-indigo-600'} font-bold text-sm`}>
                               <CreditCard size={18} /> {isPaid ? 'Payment Received' : 'Payment Link Active'}
                             </div>
                             <span className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full border flex items-center gap-1 ${badge.bg}`}>
                               {badge.icon} {badge.text}
                             </span>
                           </div>
                           
                           <p className="text-xs text-slate-500 font-medium leading-relaxed">
                             {isPaid 
                               ? 'Payment was authorized and verified in the database.' 
                               : 'Razorpay payment link generated and sent to buyer.'}
                           </p>

                           <div className="flex items-center gap-2 pt-1">
                             <button 
                               type="button"
                               onClick={() => openPaymentAudit(msg.invoice)}
                               className={`flex-1 ${isPaid ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'} font-semibold text-xs py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-colors`}
                             >
                               <ShieldCheck size={14} /> {isPaid ? 'Audit Receipt' : 'Check Status'}
                             </button>
                             <button 
                               type="button"
                               onClick={() => {
                                 navigator.clipboard.writeText(url);
                                 toast.success('Payment link copied to clipboard!');
                               }}
                               className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                             >
                               <Copy size={14} /> Copy
                             </button>
                           </div>

                           {!isPaid && msg.invoice && (
                             <button
                               type="button"
                               onClick={() => {
                                 setSelectedCashInvoice(msg.invoice);
                                 setShowCashModal(true);
                               }}
                               className="w-full mt-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-semibold py-2 rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                             >
                               <CheckCircle size={14} /> Mark Received as Cash
                             </button>
                           )}
                         </div>
                      ) : (
                         <div className={`bg-gradient-to-br ${isPaid ? 'from-emerald-700 to-teal-800' : 'from-indigo-600 to-indigo-700'} text-white shadow-xl ${isPaid ? 'shadow-emerald-500/20' : 'shadow-indigo-500/20'} rounded-2xl p-5 max-w-sm w-full space-y-3 border ${isPaid ? 'border-emerald-500/30' : 'border-indigo-500/30'}`}>
                           <div className="flex items-center justify-between font-bold text-sm border-b border-white/10 pb-2">
                             <div className="flex items-center gap-2 text-white">
                               <CreditCard size={20} /> {isPaid ? 'Payment Confirmed' : 'Razorpay Checkout'}
                             </div>
                             <span className="bg-white/20 border border-white/30 text-white text-[10px] px-2 py-0.5 rounded-full uppercase font-bold tracking-wider">
                               {isPaid ? 'PAID & VERIFIED' : 'ACTION REQUIRED'}
                             </span>
                           </div>
                           <p className="text-xs text-white/90 font-medium leading-relaxed">
                             {isPaid 
                               ? 'Your payment for this invoice was verified successfully!' 
                               : 'Click below to complete your invoice payment securely via Razorpay.'}
                           </p>
                           {isPaid ? (
                             <button 
                               type="button"
                               onClick={() => openPaymentAudit(msg.invoice)}
                               className="w-full bg-white/20 hover:bg-white/30 text-white font-bold text-xs py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 text-center transition-all backdrop-blur-sm"
                             >
                               <ShieldCheck size={16} className="text-emerald-300" /> View Payment Receipt
                             </button>
                           ) : (
                             <a 
                               href={url} 
                               target="_blank" 
                               rel="noopener noreferrer" 
                               className="bg-white text-indigo-700 hover:bg-slate-50 font-bold text-sm py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transition-all shadow-md active:scale-95 block text-center mt-2"
                             >
                               Pay Securely <ExternalLink size={16} />
                             </a>
                           )}
                         </div>
                      )}
                    </div>
                   );
                }

                // 3. PAYMENT CONFIRMATION MESSAGE (PRODUCTION-READY TRANSACTION BADGE)
                if (msg.messageType === 'PAYMENT_CONFIRMATION') {
                   return (
                    <div key={msg.id || i} className="flex justify-center my-6">
                      <div className="bg-gradient-to-r from-emerald-900/90 to-teal-900/90 text-white border border-emerald-500/40 shadow-xl rounded-2xl px-6 py-5 flex flex-col items-center gap-3 w-full max-w-md backdrop-blur-sm">
                        <div className="w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shadow-inner">
                          <ShieldCheck size={28} />
                        </div>
                        <div className="text-center space-y-1">
                          <div className="flex items-center justify-center gap-2">
                            <span className="text-xs font-bold uppercase tracking-widest bg-emerald-400/20 border border-emerald-300/30 text-emerald-200 px-2.5 py-0.5 rounded-full">
                              System Verified
                            </span>
                          </div>
                          <p className="text-lg font-black text-white">Payment Verified & Authorized</p>
                          <p className="text-xs text-emerald-200/90 font-medium">
                            {msg.content || (isMe ? "You successfully paid the invoice!" : "Payment received and updated in database.")}
                          </p>
                        </div>

                        {msg.invoice && (
                          <div className="w-full bg-black/20 border border-white/10 rounded-xl p-3 grid grid-cols-2 gap-2 text-left mt-1 text-xs">
                            <div>
                              <span className="text-[10px] text-emerald-300/70 font-semibold uppercase block">Amount Paid</span>
                              <span className="font-bold text-white text-sm">₹{msg.invoice.amount}</span>
                            </div>
                            <div>
                              <span className="text-[10px] text-emerald-300/70 font-semibold uppercase block">Status</span>
                              <span className="font-bold text-emerald-300 text-xs flex items-center gap-1">
                                <CheckCircle size={12} /> VERIFIED
                              </span>
                            </div>
                          </div>
                        )}

                        {msg.invoice && (
                          <button
                            type="button"
                            onClick={() => openPaymentAudit(msg.invoice)}
                            className="text-xs text-emerald-200 hover:text-white font-semibold flex items-center gap-1.5 underline underline-offset-4 transition-colors pt-1"
                          >
                            <FileText size={13} /> View Full Transaction Audit
                          </button>
                        )}
                      </div>
                    </div>
                   );
                }

                // 4. NORMAL TEXT MESSAGE
                return (
                  <div key={msg.id || i} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-md rounded-2xl px-5 py-3 shadow-sm ${isMe ? 'bg-primary text-white rounded-br-none' : 'bg-white text-slate-800 rounded-bl-none border border-slate-100'}`}>
                      {!isMe && <p className="text-xs text-indigo-500 mb-1 tracking-wide font-bold">{msg.sender?.name}</p>}
                      <p className="leading-relaxed">{msg.content}</p>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            <div className="h-20 bg-white border-t border-slate-200 px-6 flex items-center">
              <form onSubmit={handleSend} className="w-full flex gap-3">
                <input
                  type="text"
                  value={text}
                  onChange={e => setText(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-full px-6 py-3 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                />
                <button type="submit" className="bg-primary hover:bg-primary-hover text-white h-12 w-12 rounded-full flex items-center justify-center shadow-md transition-transform active:scale-95">
                  <Send size={20} className="ml-1" />
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
            <MessageSquare size={64} className="mb-4 opacity-20" />
            <h2 className="text-xl font-bold text-slate-500">No Chat Selected</h2>
            <p className="text-sm">Select a contact on the left to initialize a secure channel</p>
          </div>
        )}
      </div>

      {/* Create Invoice Modal */}
      {showInvoiceModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 border border-slate-100 relative">
            <button 
              type="button"
              onClick={() => setShowInvoiceModal(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 bg-slate-100 p-1.5 rounded-full transition-colors"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                <FileText size={22} />
              </div>
              <div>
                <h3 className="font-bold text-slate-800 text-lg">Create Instant Invoice</h3>
                <p className="text-xs text-slate-400">Issue invoice directly to {otherParticipantName || 'Buyer'}</p>
              </div>
            </div>

            <form onSubmit={handleCreateInvoice} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Amount (₹)</label>
                <input 
                  type="number"
                  step="0.01"
                  required
                  value={invAmount}
                  onChange={e => setInvAmount(e.target.value)}
                  placeholder="e.g. 8899"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Description / Service</label>
                <input 
                  type="text"
                  value={invDesc}
                  onChange={e => setInvDesc(e.target.value)}
                  placeholder="e.g. Web Development Project"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Due Date</label>
                <input 
                  type="date"
                  value={invDueDate}
                  onChange={e => setInvDueDate(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all"
                />
              </div>

              <div className="pt-3 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowInvoiceModal(false)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-sm py-3 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreatingInvoice}
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm py-3 rounded-xl transition-all shadow-md shadow-indigo-500/20 flex items-center justify-center gap-2"
                >
                  {isCreatingInvoice ? 'Generating...' : 'Send Invoice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Cash Payment Authorization Modal */}
      {showCashModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 border border-slate-100 relative">
            <button 
              type="button"
              onClick={() => setShowCashModal(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 bg-slate-100 p-1.5 rounded-full transition-colors"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                <CheckCircle size={22} />
              </div>
              <div>
                <h3 className="font-bold text-slate-800 text-lg">Confirm Cash Payment</h3>
                <p className="text-xs text-slate-400">Authorize offline cash payment for ₹{selectedCashInvoice?.amount}</p>
              </div>
            </div>

            <form onSubmit={handleCashPayment} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Enter Account Password to Authorize</label>
                <input 
                  type="password"
                  required
                  value={cashPassword}
                  onChange={e => setCashPassword(e.target.value)}
                  placeholder="Your SettleUp Password"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                />
              </div>

              <div className="pt-3 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowCashModal(false)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-sm py-3 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingCash}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm py-3 rounded-xl transition-all shadow-md shadow-emerald-500/20 flex items-center justify-center gap-2"
                >
                  {isSubmittingCash ? 'Confirming...' : 'Authorize Cash'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Transaction Audit Modal */}
      {auditInvoice && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 border border-slate-100 relative">
            <button 
              type="button"
              onClick={() => { setAuditInvoice(null); setAuditDetails(null); }}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 bg-slate-100 p-1.5 rounded-full transition-colors"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                <ShieldCheck size={22} />
              </div>
              <div>
                <h3 className="font-bold text-slate-800 text-lg">Transaction Audit</h3>
                <p className="text-xs text-slate-400">Verified Payment Status & Details</p>
              </div>
            </div>

            {isLoadingAudit ? (
              <div className="py-8 text-center text-slate-400 text-sm flex flex-col items-center gap-2">
                <RefreshCw size={24} className="animate-spin text-indigo-600" />
                Loading verified transaction details...
              </div>
            ) : (
              <div className="space-y-4">
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-3">
                  <div className="flex justify-between items-center border-b border-slate-200/60 pb-2">
                    <span className="text-xs text-slate-500 font-semibold">Payment Status</span>
                    <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${getStatusBadge(auditDetails?.status || auditInvoice.status).bg}`}>
                      {getStatusBadge(auditDetails?.status || auditInvoice.status).text}
                    </span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-xs text-slate-500 font-semibold">Invoice Description</span>
                    <span className="text-xs font-bold text-slate-800 max-w-[180px] truncate">{auditInvoice.description || 'System Invoice'}</span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-xs text-slate-500 font-semibold">Total Amount</span>
                    <span className="text-base font-black text-slate-900">₹{auditDetails?.amount || auditInvoice.amount}</span>
                  </div>

                  {auditDetails?.razorpayPaymentId && (
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-slate-500 font-semibold">Ref / Payment ID</span>
                      <span className="text-xs font-mono font-bold text-slate-700 bg-slate-200/60 px-2 py-0.5 rounded">
                        {auditDetails.razorpayPaymentId}
                      </span>
                    </div>
                  )}

                  {auditDetails?.paymentMethod && (
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-slate-500 font-semibold">Payment Method</span>
                      <span className="text-xs font-bold text-slate-700">{auditDetails.paymentMethod}</span>
                    </div>
                  )}

                  {auditDetails?.paidAt && (
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-slate-500 font-semibold">Authorized Date</span>
                      <span className="text-xs text-slate-600 font-medium">
                        {new Date(auditDetails.paidAt).toLocaleString()}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  {auditDetails?.razorpayPaymentId && (
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(auditDetails.razorpayPaymentId);
                        toast.success('Transaction ID copied!');
                      }}
                      className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs py-3 rounded-xl transition-colors flex items-center justify-center gap-1.5"
                    >
                      <Copy size={14} /> Copy Ref ID
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => { setAuditInvoice(null); setAuditDetails(null); }}
                    className="flex-1 bg-primary hover:bg-primary-hover text-white font-semibold text-xs py-3 rounded-xl transition-colors"
                  >
                    Close Audit
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
