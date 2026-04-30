import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Upload, FileText, Download, AlertCircle, CheckCircle2, Loader2, Copy } from 'lucide-react';
import Papa from 'papaparse';
import { useApp } from '../../context/AppContext';
import { cn } from '../../lib/utils';

interface CSVImporterProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function CSVImporter({ isOpen, onClose }: CSVImporterProps) {
  const { user, companies, addOrder, updateOrder, addNotification, orders } = useApp();
  const [file, setFile] = useState<File | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<number | null>(null);
  const [processingErrors, setProcessingErrors] = useState<string[]>([]);
  const [duplicates, setDuplicates] = useState<any[]>([]);
  const [showDuplicateDialog, setShowDuplicateDialog] = useState(false);
  const [importData, setImportData] = useState<any[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const downloadTemplate = () => {
    const headers = ['clientName', 'clientPhone', 'description', 'weight', 'length', 'width', 'height', 'destination', 'serviceType'];
    const example = ['Jean Dupont', '+221770000000', 'Vêtements et chaussures', '10.5', '0.5', '0.4', '0.3', 'Sénégal', 'aérien'];
    const csvContent = [headers, example].map(e => e.join(',')).join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'template_import_colis.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      if (selectedFile.type !== 'text/csv' && !selectedFile.name.endsWith('.csv')) {
        setError('Le fichier doit être au format CSV.');
        return;
      }
      setFile(selectedFile);
      setError(null);
      setSuccess(null);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const selectedFile = e.dataTransfer.files[0];
      if (selectedFile.type !== 'text/csv' && !selectedFile.name.endsWith('.csv')) {
        setError('Le fichier doit être au format CSV.');
        return;
      }
      setFile(selectedFile);
      setError(null);
    }
  };

  const processImport = () => {
    if (!file || !user?.companyId) return;

    setIsImporting(true);
    setError(null);

    const company = companies.find(c => c.id === user.companyId);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        try {
          const rawData = results.data as any[];
          const pendingData: any[] = [];
          const foundDuplicates: any[] = [];
          const errors: string[] = [];

          rawData.forEach((row, index) => {
            const lineNum = index + 1;
            const rowErrors: string[] = [];
            
            if (!row.clientName?.trim()) {
              rowErrors.push(`Nom du client manquant`);
            }
            if (!row.clientPhone?.trim()) {
              rowErrors.push(`Téléphone du client manquant`);
            }

            const rawServiceType = row.serviceType?.toLowerCase()?.trim() || 'aérien';
            const validServiceTypes = ['aérien', 'maritime', 'express'];
            if (!validServiceTypes.includes(rawServiceType)) {
              rowErrors.push(`Type de service invalide: "${rawServiceType}" (attendu: aérien, maritime, express)`);
            }
            
            const serviceType = rawServiceType as 'aérien' | 'maritime' | 'express';
            const weightVal = parseFloat(row.weight);
            if (serviceType !== 'maritime' && (isNaN(weightVal) || weightVal <= 0)) {
              rowErrors.push(`Poids invalide ou manquant pour service ${serviceType}`);
            }

            const l = parseFloat(row.length) || 0;
            const w = parseFloat(row.width) || 0;
            const h = parseFloat(row.height) || 0;
            
            if (rowErrors.length > 0) {
              errors.push(`Ligne ${lineNum}: ${rowErrors.join(', ')}.`);
              return;
            }

            const calculatedCbm = l * w * h;
            const matchingService = company?.services?.find(s => s.type === serviceType);
            const rate = matchingService?.pricePerUnit || 6500;
            const basePrice = serviceType === 'maritime' ? (calculatedCbm || 0) * rate : (weightVal || 0) * rate;

            // Check if trackingNumber is provided in CSV, otherwise generate it
            const trackingNumber = row.trackingNumber?.trim() || `TRX-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}-${index}`;
            
            const orderData = {
              id: trackingNumber,
              clientId: 'u_import_' + Date.now() + '_' + index,
              clientName: row.clientName.trim(),
              clientPhone: row.clientPhone.trim(),
              companyId: user.companyId,
              companyName: company?.name || 'Ma Compagnie',
              serviceId: matchingService?.id || 's_default',
              serviceType,
              status: 'received' as const,
              paymentStatus: 'unpaid' as const,
              weight: weightVal || 0,
              cbm: calculatedCbm || 0,
              dimensions: { length: l, width: w, height: h },
              price: basePrice,
              destination: row.destination?.trim() || 'Sénégal',
              trackingNumber: trackingNumber,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              description: row.description?.trim() || '',
              qrCode: trackingNumber,
            };

            // Check for duplicates
            const existingOrder = orders.find(o => o.trackingNumber === trackingNumber && o.companyId === user.companyId);
            
            if (existingOrder) {
              foundDuplicates.push({
                incoming: orderData,
                existing: existingOrder
              });
            } else {
              pendingData.push(orderData);
            }
          });

          setProcessingErrors(errors);

          if (foundDuplicates.length > 0) {
            setImportData(pendingData);
            setDuplicates(foundDuplicates);
            setShowDuplicateDialog(true);
            setIsImporting(false);
          } else {
            // Process non-duplicates immediately
            let count = 0;
            for (const order of pendingData) {
              await addOrder(order);
              count++;
            }
            finishImport(count, errors);
          }

        } catch (err) {
          console.error("Import processing error:", err);
          setError('Erreur lors du traitement du fichier.');
          setIsImporting(false);
        }
      },
      error: (err) => {
        setError('Erreur lors de la lecture du fichier : ' + err.message);
        setIsImporting(false);
      }
    });
  };

  const finishImport = (count: number, errors: string[]) => {
    setSuccess(count);
    setIsImporting(false);

    if (errors.length > 0) {
      addNotification({
        title: count === 0 ? 'Échec de l\'importation' : 'Importation partielle',
        content: count === 0 
          ? `Aucun colis n'a été importé. ${errors.length} erreurs détectées.`
          : `${count} colis importés, mais ${errors.length} lignes comportaient des erreurs.`,
        type: 'system',
        timestamp: new Date().toISOString()
      });
    }

    if (errors.length === 0 && count > 0) {
      setTimeout(() => {
        resetState();
        onClose();
      }, 2000);
    }
  };

  const resetState = () => {
    setFile(null);
    setSuccess(null);
    setError(null);
    setProcessingErrors([]);
    setImportData([]);
    setDuplicates([]);
  };

  const handleApplyDuplicates = async (resolutions: { trackingNumber: string; action: 'update' | 'skip' }[]) => {
    setIsImporting(true);
    let count = success || 0;

    // 1. Process initial pending data
    for (const order of importData) {
      await addOrder(order);
      count++;
    }

    // 2. Process duplicates based on resolution
    for (const res of resolutions) {
      const duplicate = duplicates.find(d => d.incoming.trackingNumber === res.trackingNumber);
      if (!duplicate) continue;

      if (res.action === 'update') {
        const { incoming, existing } = duplicate;
        await updateOrder(existing.id, {
          clientName: incoming.clientName,
          clientPhone: incoming.clientPhone,
          serviceType: incoming.serviceType,
          weight: incoming.weight,
          cbm: incoming.cbm,
          dimensions: incoming.dimensions,
          price: incoming.price,
          description: incoming.description,
          destination: incoming.destination,
        });
        count++;
      }
    }

    setShowDuplicateDialog(false);
    finishImport(count, processingErrors);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
          />
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-lg bg-white rounded-[40px] shadow-2xl overflow-hidden"
          >
            <div className="p-8 border-b border-slate-50 flex justify-between items-center">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Importer des colis</h2>
                <p className="text-xs text-slate-500 font-medium">Ajoutez plusieurs colis via un fichier CSV.</p>
              </div>
              <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600">
                <X size={24} />
              </button>
            </div>

            <div className="p-8 space-y-6">
              {!success ? (
                <>
                  <div 
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={cn(
                      "w-full aspect-video rounded-[32px] border-2 border-dashed flex flex-col items-center justify-center gap-4 cursor-pointer transition-all",
                      file ? "bg-blue-50 border-blue-200" : "bg-slate-50 border-slate-100 hover:border-blue-100 hover:bg-slate-100"
                    )}
                  >
                    <input 
                      type="file" 
                      ref={fileInputRef}
                      onChange={handleFileChange}
                      accept=".csv"
                      className="hidden" 
                    />
                    
                    {file ? (
                      <>
                        <div className="w-16 h-16 bg-white rounded-[20px] shadow-sm flex items-center justify-center text-blue-500">
                          <FileText size={32} />
                        </div>
                        <div className="text-center">
                          <p className="font-bold text-slate-900 leading-tight">{file.name}</p>
                          <p className="text-[12px] text-slate-400 font-medium mt-1">{(file.size / 1024).toFixed(1)} KB</p>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="w-16 h-16 bg-white rounded-[24px] shadow-sm flex items-center justify-center text-slate-400 group-hover:text-apple-blue transition-colors">
                          <Upload size={32} />
                        </div>
                        <div className="text-center">
                          <p className="font-bold text-slate-900">Glissez-déposez votre CSV</p>
                          <p className="text-[12px] text-slate-400 font-medium mt-1">Ou cliquez pour parcourir vos fichiers</p>
                        </div>
                      </>
                    )}
                  </div>

                  {error && (
                    <div className="flex items-center gap-3 p-4 bg-red-50 text-red-600 rounded-2xl animate-shake">
                      <AlertCircle size={20} className="shrink-0" />
                      <p className="text-sm font-bold">{error}</p>
                    </div>
                  )}

                  <div className="flex flex-col gap-4">
                    <button 
                      onClick={processImport}
                      disabled={!file || isImporting}
                      className="w-full py-5 bg-apple-blue text-white rounded-2xl font-bold text-[15px] uppercase tracking-widest hover:bg-blue-700 transition-all shadow-xl shadow-blue-500/20 disabled:opacity-50 flex items-center justify-center gap-3"
                    >
                      {isImporting ? (
                        <>
                          <Loader2 size={20} className="animate-spin" />
                          Traitement...
                        </>
                      ) : (
                        'Lancer l\'importation'
                      )}
                    </button>
                    
                    <button 
                      onClick={downloadTemplate}
                      className="w-full py-5 bg-white text-slate-600 rounded-2xl border border-slate-100 font-bold text-[13px] uppercase tracking-widest hover:bg-slate-50 transition-all flex items-center justify-center gap-3"
                    >
                      <Download size={18} /> Télécharger le template
                    </button>
                  </div>
                </>
              ) : (
                <div className="py-6 flex flex-col items-center">
                  <div className={cn(
                    "w-16 h-16 rounded-[24px] flex items-center justify-center mb-6",
                    success && success > 0 ? "bg-green-100 text-green-600" : "bg-red-100 text-red-600"
                  )}>
                    {success && success > 0 ? <CheckCircle2 size={32} /> : <AlertCircle size={32} />}
                  </div>
                  
                  <h3 className="text-xl font-bold text-slate-900 mb-2">
                    {success && success > 0 ? 'Importation Terminée' : 'Importation Échouée'}
                  </h3>
                  
                  <p className="text-slate-500 font-medium text-center mb-8">
                    {success && success > 0 
                      ? `${success} colis ont été ajoutés à votre inventaire.`
                      : "Aucun colis n'a pu être importé."}
                  </p>

                  {processingErrors.length > 0 && (
                    <div className="w-full max-h-[300px] overflow-hidden flex flex-col bg-slate-50 rounded-3xl border border-slate-100 mb-8">
                      <div className="p-4 border-b border-slate-200/50 bg-slate-100/50 flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Rapport d'erreurs ({processingErrors.length})</span>
                      </div>
                      <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
                        {processingErrors.map((err, i) => (
                          <div key={i} className="flex gap-3 text-[13px] leading-relaxed">
                            <AlertCircle size={14} className="text-red-500 shrink-0 mt-0.5" />
                            <span className="text-slate-600 font-medium">{err}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <button 
                    onClick={() => {
                      resetState();
                      if (success && success > 0 && processingErrors.length === 0) {
                        onClose();
                      }
                    }}
                    className="w-full py-4 bg-slate-900 text-white rounded-2xl font-bold text-[14px] hover:bg-slate-800 transition-all"
                  >
                    Fermer le rapport
                  </button>
                </div>
              )}
            </div>

            <AnimatePresence>
              {showDuplicateDialog && (
                <div className="absolute inset-0 z-[200] flex items-center justify-center p-4">
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 bg-slate-900/80 backdrop-blur-md"
                  />
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.9, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, y: 20 }}
                    className="relative w-full max-w-md bg-white rounded-[40px] shadow-2xl p-8 overflow-hidden"
                  >
                    <div className="w-14 h-14 bg-amber-50 text-amber-500 rounded-2xl flex items-center justify-center mb-6">
                      <Copy size={28} />
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 mb-2">Doublons détectés</h3>
                    <p className="text-slate-500 text-sm font-medium mb-6">
                      {duplicates.length} colis avec des numéros de suivi déjà enregistrés ont été trouvés dans votre fichier.
                    </p>

                    <div className="max-h-[160px] overflow-y-auto mb-8 pr-2 space-y-2 custom-scrollbar">
                      {duplicates.map((d, i) => (
                        <div key={i} className="p-3 bg-slate-50 rounded-xl flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-700">{d.incoming.trackingNumber}</span>
                          <span className="text-[10px] uppercase font-black text-slate-400">{d.incoming.clientName}</span>
                        </div>
                      ))}
                    </div>
                    
                    <div className="flex flex-col gap-3">
                      <button 
                        onClick={() => handleApplyDuplicates(duplicates.map(d => ({ trackingNumber: d.incoming.trackingNumber, action: 'update' })))}
                        className="w-full py-4 bg-apple-blue text-white rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 text-sm"
                      >
                        Mettre à jour les existants
                      </button>
                      <button 
                        onClick={() => handleApplyDuplicates(duplicates.map(d => ({ trackingNumber: d.incoming.trackingNumber, action: 'skip' })))}
                        className="w-full py-4 bg-slate-100 text-slate-600 rounded-2xl font-bold hover:bg-slate-200 transition-all text-sm"
                      >
                        Ignorer les doublons
                      </button>
                      <button 
                        onClick={() => setShowDuplicateDialog(false)}
                        className="w-full py-2 text-slate-400 font-bold hover:text-slate-600 text-xs mt-2"
                      >
                        Annuler l'importation
                      </button>
                    </div>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
