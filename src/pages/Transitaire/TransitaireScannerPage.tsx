import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { 
  QrCode, ArrowLeft, Package, CheckCircle2, 
  AlertCircle, Loader2, Camera, RefreshCw, X, 
  Scale, Truck, Plus, Info, Layout, Ship, Plane, Search, Zap
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { supabase } from '../../lib/supabase';
import TransitaireSidebar from '../../components/Transitaire/Sidebar';
import { cn, formatPrice } from '../../lib/utils';

export default function TransitaireScannerPage() {
  const navigate = useNavigate();
  const { user, orders, updateOrder, addOrder, shipments, updateShipment, companies, sidebarCollapsed } = useApp();
  
  // Scanner state
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanMode, setScanMode] = useState<'receipt' | 'shipment'>('receipt');
  const [status, setStatus] = useState<'idle' | 'scanning' | 'success' | 'found_new' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  
  // Data state
  const [scannedTrackingNumber, setScannedTrackingNumber] = useState('');
  const [scannedOrder, setScannedOrder] = useState<any>(null);
  const [selectedShipmentId, setSelectedShipmentId] = useState<string>('');
  const [isUpdating, setIsUpdating] = useState(false);

  // Form state for reception
  const [finalWeight, setFinalWeight] = useState('');
  const [finalLength, setFinalLength] = useState('');
  const [finalWidth, setFinalWidth] = useState('');
  const [finalHeight, setFinalHeight] = useState('');
  const [newOrderData, setNewOrderData] = useState({
    clientName: '',
    clientPhone: '',
    serviceType: 'aérien' as 'aérien' | 'maritime' | 'express',
    destination: 'Sénégal',
    description: ''
  });

  const scannerRef = useRef<Html5QrcodeScanner | null>(null);

  // Check Camera Permission
  useEffect(() => {
    checkPermission();
  }, []);

  const checkPermission = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      // If we get here, permission is granted
      stream.getTracks().forEach(track => track.stop()); // Stop the stream immediately
      setHasPermission(true);
      setIsScanning(true);
    } catch (err) {
      console.error("Camera permission error:", err);
      setHasPermission(false);
    }
  };

  // Initialize Scanner
  useEffect(() => {
    if (hasPermission && isScanning && !scannedOrder && status !== 'found_new') {
      // Small delay to ensure container is ready
      const timer = setTimeout(() => {
        try {
          const scanner = new Html5QrcodeScanner(
            "qr-reader",
            { fps: 15, qrbox: { width: 250, height: 250 } },
            /* verbose= */ false
          );

          scanner.render(onScanSuccess, onScanFailure);
          scannerRef.current = scanner;
        } catch (err) {
          console.error("Scanner init error:", err);
        }
      }, 300);
      
      return () => {
        clearTimeout(timer);
        if (scannerRef.current) {
          scannerRef.current.clear().catch(e => console.error("Scanner clear error:", e));
          scannerRef.current = null;
        }
      };
    }
  }, [hasPermission, isScanning, scannedOrder, status, scanMode]);

  const onScanSuccess = async (decodedText: string) => {
    let trackingNumber = decodedText.trim();
    // Handle URL if necessary
    if (trackingNumber.includes('/track/')) {
      trackingNumber = trackingNumber.split('/track/').pop()?.split('?')[0] || trackingNumber;
    }

    setScannedTrackingNumber(trackingNumber);
    setStatus('scanning');

    try {
      // Find order
      let order = orders.find(o => o.trackingNumber === trackingNumber || o.id === trackingNumber);
      
      if (!order) {
        const { data: dbOrder } = await supabase
          .from('orders')
          .select('*')
          .or(`id.eq.${trackingNumber},tracking_number.eq.${trackingNumber}`)
          .maybeSingle();
        
        if (dbOrder) {
          order = {
            ...dbOrder,
            clientId: dbOrder.client_id,
            companyId: dbOrder.company_id,
            clientName: dbOrder.client_name,
            clientPhone: dbOrder.client_phone,
            serviceType: dbOrder.service_type,
            paymentStatus: dbOrder.payment_status
          };
        }
      }

      if (order) {
        if (order.companyId !== user?.companyId) {
          setErrorMessage("Ce colis appartient à une autre compagnie logistique.");
          setStatus('error');
          return;
        }

        setScannedOrder(order);
        setFinalWeight(order.weight?.toString() || '');
        if (order.dimensions) {
          setFinalLength(order.dimensions.length?.toString() || '');
          setFinalWidth(order.dimensions.width?.toString() || '');
          setFinalHeight(order.dimensions.height?.toString() || '');
        }
        
        setStatus('success');
        setIsScanning(false);
        if (scannerRef.current) scannerRef.current.clear();
      } else {
        // Not found
        if (scanMode === 'receipt') {
          setStatus('found_new');
          setIsScanning(false);
          if (scannerRef.current) scannerRef.current.clear();
        } else {
          setErrorMessage("Colis non trouvé. L'association à une expédition nécessite un colis existant.");
          setStatus('error');
        }
      }
    } catch (err) {
      console.error("Scan processing error:", err);
      setErrorMessage("Erreur technique lors de la recherche du colis.");
      setStatus('error');
    }
  };

  const onScanFailure = (error: any) => {
    // Ignore frequent scanning failures
  };

  const handleConfirmReceipt = async () => {
    if (!user?.companyId) return;
    setIsUpdating(true);

    try {
      if (status === 'found_new') {
        const company = companies.find(c => c.id === user.companyId);
        const matchingService = company?.services?.find(s => s.type === newOrderData.serviceType);
        const rate = matchingService?.pricePerUnit || 0;
        
        let price = 0;
        if (newOrderData.serviceType === 'maritime') {
          const cbm = (parseFloat(finalLength) || 0) * (parseFloat(finalWidth) || 0) * (parseFloat(finalHeight) || 0);
          price = cbm * rate;
        } else {
          price = (parseFloat(finalWeight) || 0) * rate;
        }

        const orderData = {
          id: scannedTrackingNumber,
          clientId: 'u_scan_' + Date.now(),
          clientName: newOrderData.clientName,
          clientPhone: newOrderData.clientPhone,
          companyId: user.companyId,
          companyName: company?.name || '',
          serviceId: 's_default',
          serviceType: newOrderData.serviceType,
          status: 'received' as const,
          paymentStatus: 'unpaid' as const,
          weight: parseFloat(finalWeight) || 0,
          dimensions: {
            length: parseFloat(finalLength) || 0,
            width: parseFloat(finalWidth) || 0,
            height: parseFloat(finalHeight) || 0
          },
          price,
          destination: newOrderData.destination,
          trackingNumber: scannedTrackingNumber,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          description: newOrderData.description,
          qrCode: scannedTrackingNumber,
        };

        await addOrder(orderData);
      } else if (scannedOrder) {
        const company = companies.find(c => c.id === user.companyId);
        const matchingService = company?.services?.find(s => s.type === scannedOrder.serviceType);
        const rate = matchingService?.pricePerUnit || 0;
        
        let price = 0;
        let updates: any = { 
          status: 'received', 
          updatedAt: new Date().toISOString() 
        };

        if (scannedOrder.serviceType === 'maritime') {
          const l = parseFloat(finalLength) || 0;
          const w = parseFloat(finalWidth) || 0;
          const h = parseFloat(finalHeight) || 0;
          const cbm = l * w * h;
          price = cbm * rate;
          updates.dimensions = { length: l, width: w, height: h };
          updates.cbm = cbm;
        } else {
          const w = parseFloat(finalWeight) || 0;
          price = w * rate;
          updates.weight = w;
        }
        
        updates.price = price;
        await updateOrder(scannedOrder.id, updates);
      }

      resetScanner();
    } catch (err) {
      console.error("Update error:", err);
      setErrorMessage("Échec de la validation de la réception.");
      setStatus('error');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleAddToShipment = async () => {
    if (!scannedOrder || !selectedShipmentId) return;
    setIsUpdating(true);

    try {
      const shipment = shipments.find(s => s.id === selectedShipmentId);
      if (!shipment) return;

      const orderIds = [...(shipment.orders || []), scannedOrder.id];
      await updateShipment(selectedShipmentId, { orders: orderIds, status: 'preparation' });
      await updateOrder(scannedOrder.id, { status: 'loaded' });

      resetScanner();
    } catch (err) {
      console.error("Link to shipment error:", err);
      setErrorMessage("Échec de l'association à l'expédition.");
      setStatus('error');
    } finally {
      setIsUpdating(false);
    }
  };

  const resetScanner = () => {
    setScannedOrder(null);
    setStatus('idle');
    setErrorMessage('');
    setIsScanning(true);
    setScannedTrackingNumber('');
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB]">
      <TransitaireSidebar />
      <main className={cn(
        "p-4 lg:p-8 transition-all duration-300",
        sidebarCollapsed ? "lg:ml-24" : "lg:ml-72"
      )}>
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
          <div className="flex items-center gap-6">
            <button 
              onClick={() => navigate('/transitaire/dashboard')}
              className="w-12 h-12 bg-white border border-slate-100 rounded-2xl shadow-sm flex items-center justify-center hover:bg-slate-50 transition-all text-slate-600"
            >
              <ArrowLeft size={24} />
            </button>
            <div>
              <h1 className="text-3xl font-black text-slate-900 tracking-tight">Scanner Logistique</h1>
              <p className="text-slate-400 font-medium text-sm">Gérez les entrées et les expéditions par QR Code.</p>
            </div>
          </div>

          <div className="bg-white p-1.5 rounded-2xl border border-slate-100 shadow-sm flex gap-1 self-start">
            <button 
              onClick={() => { setScanMode('receipt'); resetScanner(); }}
              className={cn(
                "px-4 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-widest transition-all flex items-center gap-2",
                scanMode === 'receipt' ? "bg-apple-blue text-white shadow-lg shadow-blue-500/20" : "text-slate-400 hover:text-slate-600"
              )}
            >
              <Package size={16} /> Réception
            </button>
            <button 
              onClick={() => { setScanMode('shipment'); resetScanner(); }}
              className={cn(
                "px-4 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-widest transition-all flex items-center gap-2",
                scanMode === 'shipment' ? "bg-apple-blue text-white shadow-lg shadow-blue-500/20" : "text-slate-400 hover:text-slate-600"
              )}
            >
              <Truck size={16} /> Expédition
            </button>
          </div>
        </header>

        <div className="grid lg:grid-cols-2 gap-10 items-start">
          {/* Scanner Viewport */}
          <div className="space-y-6">
            <div className="bg-white p-3 rounded-[32px] shadow-2xl border-4 border-white relative overflow-hidden group">
              {hasPermission === false ? (
                <div className="aspect-square bg-red-50 flex flex-col items-center justify-center text-center p-10 rounded-[28px]">
                  <div className="w-20 h-20 bg-white rounded-3xl flex items-center justify-center shadow-xl mb-6 text-red-500">
                    <Camera size={40} />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-2">Accès Caméra Refusé</h3>
                  <p className="text-slate-500 font-medium mb-8 max-w-xs">
                    Veuillez autoriser l'accès à la caméra dans les réglages de votre navigateur pour utiliser le scanner.
                  </p>
                  <button 
                    onClick={checkPermission}
                    className="px-6 py-3 bg-red-600 text-white rounded-2xl font-bold flex items-center gap-2 hover:bg-red-700 transition-all"
                  >
                    <RefreshCw size={18} /> Réessayer
                  </button>
                </div>
              ) : !isScanning ? (
                <div className="aspect-square bg-green-50 flex flex-col items-center justify-center rounded-[28px]">
                  <motion.div 
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="w-24 h-24 bg-white rounded-full flex items-center justify-center shadow-xl text-green-500 mb-6"
                  >
                    <CheckCircle2 size={48} />
                  </motion.div>
                  <p className="font-black text-slate-900 uppercase tracking-widest text-sm">Scan Réussi</p>
                </div>
              ) : (
                <div id="qr-reader" className="w-full aspect-square overflow-hidden rounded-[28px]"></div>
              )}

              {/* Status Overlays */}
              <AnimatePresence>
                {status === 'error' && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 z-20 bg-red-600/90 backdrop-blur-sm flex flex-col items-center justify-center p-8 text-center"
                  >
                    <AlertCircle size={48} className="text-white mb-4" />
                    <h3 className="text-white text-xl font-bold mb-2">Erreur</h3>
                    <p className="text-white/80 font-medium text-sm mb-8">{errorMessage}</p>
                    <button 
                      onClick={resetScanner}
                      className="px-6 py-3 bg-white text-red-600 rounded-2xl font-bold shadow-xl"
                    >
                      Réessayer
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="bg-apple-blue/5 p-6 rounded-[24px] border border-apple-blue/10 flex gap-4">
              <Zap size={24} className="text-apple-blue shrink-0" />
              <p className="text-[13px] text-slate-600 font-medium leading-relaxed">
                {scanMode === 'receipt' 
                  ? "Pelez l'étiquette QR fournie par le client et scannez-la pour enregistrer l'entrée au dépôt."
                  : "Scannez un colis déjà reçu pour l'ajouter à un groupage ou une expédition en cours."}
              </p>
            </div>
          </div>

          {/* Action/Detail View */}
          <div className="space-y-6">
            <AnimatePresence mode="wait">
              {scannedOrder || status === 'found_new' ? (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="bg-white p-8 md:p-10 rounded-[40px] shadow-xl border border-slate-100"
                >
                  <div className="flex justify-between items-start mb-8">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 bg-slate-100 text-slate-900 rounded-[20px] flex items-center justify-center">
                        <Package size={28} />
                      </div>
                      <div>
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-0.5">
                          {status === 'found_new' ? 'Nouveau Colis' : 'Colis Identifié'}
                        </span>
                        <h2 className="text-xl font-bold text-slate-900 tracking-tight">{scannedTrackingNumber}</h2>
                      </div>
                    </div>
                    <button onClick={resetScanner} className="p-2 text-slate-400 hover:text-slate-600">
                      <X size={20} />
                    </button>
                  </div>

                  {scanMode === 'receipt' ? (
                    <div className="space-y-8">
                      {status === 'found_new' ? (
                        <div className="space-y-5">
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider ml-1">Client</label>
                              <input 
                                type="text"
                                value={newOrderData.clientName}
                                onChange={e => setNewOrderData({...newOrderData, clientName: e.target.value})}
                                placeholder="Nom complet"
                                className="w-full px-4 py-3.5 bg-slate-50 border-none rounded-2xl font-bold focus:ring-2 focus:ring-apple-blue transition-all"
                              />
                            </div>
                            <div className="space-y-2">
                              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider ml-1">Téléphone</label>
                              <input 
                                type="tel"
                                value={newOrderData.clientPhone}
                                onChange={e => setNewOrderData({...newOrderData, clientPhone: e.target.value})}
                                placeholder="Numéro"
                                className="w-full px-4 py-3.5 bg-slate-50 border-none rounded-2xl font-bold focus:ring-2 focus:ring-apple-blue transition-all"
                              />
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider ml-1">Service</label>
                              <select 
                                value={newOrderData.serviceType}
                                onChange={e => setNewOrderData({...newOrderData, serviceType: e.target.value as any})}
                                className="w-full px-4 py-3.5 bg-slate-50 border-none rounded-2xl font-bold focus:ring-2 focus:ring-apple-blue transition-all appearance-none"
                              >
                                <option value="aérien">Aérien</option>
                                <option value="express">Express</option>
                                <option value="maritime">Maritime</option>
                              </select>
                            </div>
                            <div className="space-y-2">
                              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider ml-1">Destination</label>
                              <input 
                                type="text"
                                value={newOrderData.destination}
                                onChange={e => setNewOrderData({...newOrderData, destination: e.target.value})}
                                className="w-full px-4 py-3.5 bg-slate-50 border-none rounded-2xl font-bold focus:ring-2 focus:ring-apple-blue transition-all"
                              />
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-4">
                          <div className="p-4 bg-slate-50 rounded-2xl">
                            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1">Passager</span>
                            <p className="font-bold text-slate-900 truncate">{scannedOrder.clientName}</p>
                          </div>
                          <div className="p-4 bg-slate-50 rounded-2xl">
                            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1">Type</span>
                            <div className="flex items-center gap-2">
                              {scannedOrder.serviceType === 'maritime' ? <Ship size={14} className="text-apple-blue" /> : <Plane size={14} className="text-apple-blue" />}
                              <p className="font-bold text-slate-900 capitalize">{scannedOrder.serviceType}</p>
                            </div>
                          </div>
                        </div>
                      )}

                      <div className="pt-4 border-t border-slate-100">
                        {(scannedOrder?.serviceType === 'maritime' || newOrderData.serviceType === 'maritime') ? (
                          <div className="space-y-4">
                            <div className="flex items-center justify-between mb-2">
                              <label className="text-xs font-black text-slate-900 uppercase tracking-wider">Dimensions (Mètres)</label>
                              <span className="text-[10px] font-bold text-apple-blue">CBM: {(parseFloat(finalLength) || 0) * (parseFloat(finalWidth) || 0) * (parseFloat(finalHeight) || 0)}</span>
                            </div>
                            <div className="grid grid-cols-3 gap-3">
                              <input type="number" step="0.01" value={finalLength} onChange={e => setFinalLength(e.target.value)} placeholder="Long." className="w-full p-4 bg-slate-50 border-none rounded-xl font-bold text-center" />
                              <input type="number" step="0.01" value={finalWidth} onChange={e => setFinalWidth(e.target.value)} placeholder="Larg." className="w-full p-4 bg-slate-50 border-none rounded-xl font-bold text-center" />
                              <input type="number" step="0.01" value={finalHeight} onChange={e => setFinalHeight(e.target.value)} placeholder="Haut." className="w-full p-4 bg-slate-50 border-none rounded-xl font-bold text-center" />
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-4 text-center">
                            <label className="text-xs font-black text-slate-900 uppercase tracking-wider block mb-4">Poids Réel Mesuré (Kg)</label>
                            <input 
                              type="number"
                              step="0.1"
                              value={finalWeight}
                              onChange={e => setFinalWeight(e.target.value)}
                              placeholder="0.0"
                              className="w-full py-8 bg-slate-50 border-none rounded-[32px] text-4xl font-black text-slate-900 text-center focus:ring-4 focus:ring-apple-blue/10"
                            />
                          </div>
                        )}
                      </div>

                      <button 
                        onClick={handleConfirmReceipt}
                        disabled={isUpdating}
                        className="w-full py-6 bg-slate-900 text-white rounded-[24px] font-bold text-[16px] shadow-xl hover:bg-slate-800 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
                      >
                        {isUpdating ? <Loader2 className="animate-spin" /> : <>Confirmer la Réception <CheckCircle2 size={20} /></>}
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-8">
                      <div className="p-6 bg-blue-50/50 rounded-3xl border border-blue-100 flex gap-4">
                        <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-sm text-apple-blue shrink-0">
                          <Truck size={24} />
                        </div>
                        <div>
                          <p className="text-[13px] font-bold text-slate-900 mb-1">Associer à une expédition</p>
                          <p className="text-[11px] text-slate-500 font-medium">Ce colis sera marqué comme "Chargé" et fera partie du manifeste de l'expédition choisie.</p>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <label className="text-xs font-black text-slate-900 uppercase tracking-wider ml-1">Sélectionner l'expédition</label>
                        <div className="grid gap-3 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                          {shipments.filter(s => s.status !== 'completed' && s.companyId === user?.companyId).length > 0 ? (
                            shipments.filter(s => s.status !== 'completed' && s.companyId === user?.companyId).map(s => (
                              <button
                                key={s.id}
                                onClick={() => setSelectedShipmentId(s.id)}
                                className={cn(
                                  "p-4 rounded-2xl border-2 text-left transition-all",
                                  selectedShipmentId === s.id 
                                    ? "border-apple-blue bg-blue-50/30" 
                                    : "border-slate-50 hover:border-slate-100 bg-white"
                                )}
                              >
                                <div className="flex justify-between items-center mb-2">
                                  <span className="text-[10px] font-black text-apple-blue uppercase tracking-widest">{s.reference}</span>
                                  <span className="text-[10px] font-bold text-slate-400 capitalize">{s.status}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                  <p className="font-bold text-slate-900 text-sm">{s.departurePort} → {s.arrivalPort}</p>
                                  <span className="text-[11px] font-bold text-slate-500">{(s.orderIds?.length || 0)} colis</span>
                                </div>
                              </button>
                            ))
                          ) : (
                            <div className="p-8 text-center bg-slate-50 rounded-3xl border border-dashed border-slate-200">
                              <p className="text-sm font-medium text-slate-400">Aucune expédition active disponible.</p>
                              <button onClick={() => navigate('/transitaire/shipments')} className="mt-4 text-apple-blue font-bold text-xs">Créer une expédition</button>
                            </div>
                          )}
                        </div>
                      </div>

                      <button 
                        onClick={handleAddToShipment}
                        disabled={isUpdating || !selectedShipmentId}
                        className="w-full py-6 bg-apple-blue text-white rounded-[24px] font-bold text-[16px] shadow-xl shadow-blue-500/20 hover:bg-blue-700 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
                      >
                        {isUpdating ? <Loader2 className="animate-spin" /> : <>Associer à l'Expédition <Plus size={20} /></>}
                      </button>
                    </div>
                  )}
                </motion.div>
              ) : (
                <div className="bg-white p-12 rounded-[40px] shadow-sm border border-slate-100 flex flex-col items-center justify-center text-center h-full min-h-[400px]">
                  <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center mb-8 text-slate-200">
                    <QrCode size={56} />
                  </div>
                  <h3 className="text-2xl font-black text-slate-900 mb-3 tracking-tight">Prêt pour le Scan</h3>
                  <p className="text-slate-400 font-medium max-w-xs leading-relaxed">
                    Placez le QR Code dans le champ de vision de la caméra pour l'identifier automatiquement.
                  </p>
                  
                  <div className="mt-12 w-full grid grid-cols-2 gap-4">
                    <div className="p-4 bg-slate-50 rounded-2xl">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Mode Actuel</p>
                      <p className="text-sm font-bold text-apple-blue capitalize">{scanMode === 'receipt' ? 'Réception Dépôt' : 'Mise en Expédition'}</p>
                    </div>
                    <div className="p-4 bg-slate-50 rounded-2xl text-center">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Stats Session</p>
                      <p className="text-sm font-bold text-slate-900">0 Scan</p>
                    </div>
                  </div>
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>
    </div>
  );
}
