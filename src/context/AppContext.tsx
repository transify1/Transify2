import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Company, Order, Message, Review, Shipment } from '../types';
import { supabase, hasSupabaseConfig } from '../lib/supabase';
import { requestNotificationPermission, showPushNotification } from '../lib/notifications';

interface AppContextType {
  user: User | null;
  setUser: (user: User | null) => void;
  companies: Company[];
  orders: Order[];
  messages: Message[];
  reviews: Review[];
  shipments: Shipment[];
  notifications: any[];
  tickets: any[];
  addOrder: (order: Order) => void;
  updateOrder: (orderId: string, updates: Partial<Order>) => void;
  addReview: (review: Review) => void;
  addMessage: (message: Message) => void;
  addTicket: (ticket: any) => Promise<void>;
  markAsRead: (senderId: string) => void;
  updateSubscription: (plan: string) => void;
  toggleFavorite: (companyId: string) => void;
  addShipment: (shipment: Shipment) => void;
  updateShipment: (shipmentId: string, updates: Partial<Shipment>) => void;
  addNotification: (notif: any) => void;
  markNotificationAsRead: (id: string) => void;
  markAllNotificationsAsRead: () => void;
  updateCompany: (companyId: string, updates: Partial<Company>) => void;
  updateProfile: (updates: Partial<User>) => Promise<void>;
  addCompany: (company: Company) => void;
  deleteOrder: (id: string) => Promise<void>;
  deleteShipment: (id: string) => Promise<void>;
  deleteAccount: () => Promise<void>;
  toasts: Toast[];
  addToast: (toast: Omit<Toast, 'id'>) => void;
  removeToast: (id: string) => void;
  language: string;
  setLanguage: (lang: string) => void;
  currency: string;
  setCurrency: (curr: string) => void;
  formatPrice: (price: number) => string;
  t: (key: string) => string;
  logout: () => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  loading: boolean;
  supabaseStatus: { success: boolean; message: string; usingFallback: boolean } | null;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export interface Toast {
  id: string;
  title: string;
  content: string;
  type: 'order' | 'message' | 'system';
  duration?: number;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const userRef = React.useRef<User | null>(null);
  
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const [companies, setCompanies] = useState<Company[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    if (user?.role === 'transitaire') {
      requestNotificationPermission();
    }
  }, [user?.id, user?.role]);

  const [language, setLanguage] = useState('Français (FR)');
  const [currency, setCurrency] = useState('FCFA');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [supabaseStatus, setSupabaseStatus] = useState<{ success: boolean; message: string; usingFallback: boolean } | null>(null);

  // Initial data and Auth state
  useEffect(() => {
    let mounted = true;

    const initializeApp = async () => {
      // Check Supabase connection
      const { verifyConnection, configStatus } = await import('../lib/supabase');
      const status = await verifyConnection();
      setSupabaseStatus({ ...status, usingFallback: configStatus.usingFallback });

      if (!hasSupabaseConfig) {
        if (mounted) setLoading(false);
        return;
      }

      try {
        // 1. Get Auth Session with a shorter timeout for blocking UI (5s)
        // We let onAuthStateChange handle the actual heavy lifting later
        const sessionPromise = supabase.auth.getSession();
        const fastTimeoutPromise = new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Fast timeout')), 5000)
        );

        let sessionData: any = { session: null };
        try {
          const result = await Promise.race([sessionPromise, fastTimeoutPromise]) as any;
          sessionData = result.data || { session: null };
        } catch (e) {
          // If it's a timeout, we don't worry, onAuthStateChange will kick in
          console.log('Initial fast session fetch timed out - continuing in background');
        }

        const session = sessionData?.session;
        let profile = null;

        if (session && mounted) {
          // Set mini-user from metadata immediately to avoid redirect-back during init
          const meta = session.user.user_metadata;
          if (meta && meta.role) {
            setUser({
              id: session.user.id,
              name: meta.name || 'Utilisateur',
              email: session.user.email || '',
              role: meta.role,
              country: '',
              phone: '',
              favorites: [],
              profileProgress: 0,
              addresses: []
            } as any);
          }

          try {
            // Fetch profile with timeout
            const profilePromise = supabase
              .from('profiles')
              .select('*')
              .eq('id', session.user.id)
              .maybeSingle();

            const profileResult = await Promise.race([profilePromise, fastTimeoutPromise]) as any;
            profile = profileResult.data;

            if (profile) {
              const mappedUser = {
                id: profile.id,
                name: profile.name,
                email: profile.email,
                role: profile.role,
                country: profile.country,
                phone: profile.phone,
                avatar: profile.avatar,
                companyId: profile.company_id,
                subscription: profile.subscription,
                favorites: profile.favorites,
                profileProgress: profile.profile_progress,
                addresses: profile.addresses || []
              };
              setUser(mappedUser);
            }
          } catch (e) {
            console.error('Profile fetch during init failed:', e);
          }
        }

        // 2. Public Data Fetching (Non-blocking for Auth)
        const publicPromises = [
          supabase.from('companies').select('*'),
          supabase.from('reviews').select('*').order('created_at', { ascending: false })
        ];

        // We run public data fetch, but we'll unblock UI regardless soon
        Promise.allSettled(publicPromises).then((results) => {
          if (!mounted) return;
          results.forEach((res, index) => {
            if (res.status === 'fulfilled') {
              const { data, error } = (res.value as any);
              if (error || !data) return;

              if (index === 0) {
                const mappedCompanies = data.map((c: any) => {
                  const gallery = c.gallery || [];
                  const dashboardImage = 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=2015&auto=format&fit=crop';
                  
                  // Ensure dashboard is the first image if not already present
                  const updatedGallery = gallery.includes(dashboardImage) 
                    ? [dashboardImage, ...gallery.filter((img: string) => img !== dashboardImage)]
                    : [dashboardImage, ...gallery];

                  return {
                    ...c,
                    addressChina: c.address_china,
                    addressAfrica: c.address_africa,
                    reviewCount: c.review_count,
                    showTotalPackages: c.show_total_packages,
                    showPrice: c.show_price,
                    showReviews: c.show_reviews,
                    pricingPolicy: c.pricing_policy,
                    gallery: updatedGallery
                  };
                });
                setCompanies(mappedCompanies);
              }
              if (index === 1) setReviews(data.map((r: any) => ({
                ...r,
                orderId: r.order_id,
                companyId: r.company_id,
                clientId: r.client_id,
                clientName: r.client_name,
                createdAt: r.created_at
              })));
            }
          });
        });

        // 3. fetch private heavy data in the background if logged in
        if (session && profile && mounted) {
          const fetchPrivateData = async () => {
            const privatePromises: any[] = [];
            const labels: string[] = [];

            const orderFilter = profile.role === 'client' 
              ? supabase.from('orders').select('*').eq('client_id', session.user.id)
              : profile.company_id 
                ? supabase.from('orders').select('*').eq('company_id', profile.company_id)
                : null;

            if (orderFilter) {
              privatePromises.push(orderFilter.order('created_at', { ascending: false }));
              labels.push('orders');
            }

            const shipmentFilter = profile.role === 'transitaire' && profile.company_id
              ? supabase.from('shipments').select('*').eq('company_id', profile.company_id)
              : supabase.from('shipments').select('*').eq('id', 'none');

            privatePromises.push(
              supabase.from('messages').select('*').or(`sender_id.eq.${session.user.id},receiver_id.eq.${session.user.id}`).order('timestamp', { ascending: true }),
              shipmentFilter.order('created_at', { ascending: false }),
              supabase.from('notifications').select('*').eq('user_id', session.user.id).order('created_at', { ascending: false }),
              supabase.from('tickets').select('*').eq('user_id', session.user.id).order('created_at', { ascending: false })
            );
            labels.push('messages', 'shipments', 'notifications', 'tickets');

            const results = await Promise.allSettled(privatePromises);
            if (!mounted) return;
            
            results.forEach((res, i) => {
              if (res.status === 'fulfilled') {
                const { data, error } = res.value as any;
                if (error || !data) return;
                const label = labels[i];

                if (label === 'orders') setOrders(data.map((o: any) => ({
                  ...o,
                  clientId: o.client_id,
                  clientName: o.client_name,
                  clientPhone: o.client_phone,
                  clientPhone2: o.client_phone2,
                  companyId: o.company_id,
                  companyName: o.company_name,
                  serviceId: o.service_id,
                  serviceType: o.service_type,
                  trackingNumber: o.tracking_number,
                  paymentStatus: o.payment_status,
                  createdAt: o.created_at,
                  updatedAt: o.updated_at,
                  qrCode: o.qr_code,
                  departureDate: o.departure_date,
                  estimatedArrival: o.estimated_arrival,
                  reviewed: o.reviewed
                })));

                if (label === 'messages') setMessages(data.map((m: any) => ({
                  ...m,
                  senderId: m.sender_id,
                  receiverId: m.receiver_id,
                  senderName: m.sender_name,
                  orderId: m.order_id
                })));

                if (label === 'shipments') setShipments(data.map((s: any) => ({
                  ...s,
                  companyId: s.company_id,
                  departureDate: s.departure_date,
                  packageCount: s.package_count,
                  orders: s.order_ids
                })));

                if (label === 'notifications') setNotifications(data.map((n: any) => ({
                  ...n,
                  userId: n.user_id,
                  createdAt: n.created_at
                })));

                if (label === 'tickets') setTickets(data.map((t: any) => ({
                  ...t,
                  userId: t.user_id,
                  createdAt: t.created_at,
                  updatedAt: t.updated_at
                })));
              }
            });
          };

          fetchPrivateData();
        }

      } catch (error) {
        console.error('Error during AppContext initialization:', error);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    initializeApp();

    // Master Failsafe: Always unblock UI after 10 seconds
    const masterTimer = setTimeout(() => {
      if (mounted) setLoading(false);
    }, 10000);

    if (!hasSupabaseConfig) return;

    const { data: { subscription: authSubscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (mounted) {
        if (session) {
          // Immediately set a mini-user from metadata if possible to speed up transitions
          const meta = session.user.user_metadata;
          if (meta && meta.role && !userRef.current) {
            setUser({
              id: session.user.id,
              name: meta.name || 'Utilisateur',
              email: session.user.email || '',
              role: meta.role,
              country: '',
              phone: '',
              favorites: [],
              profileProgress: 0,
              addresses: []
            } as any);
          }

          // Then fetch the full profile in the background
          try {
            const { data: profile, error } = await supabase
              .from('profiles')
              .select('*')
              .eq('id', session.user.id)
              .maybeSingle();
            
            if (mounted && profile) {
              const mappedUser: User = {
                id: profile.id,
                name: profile.name,
                email: profile.email,
                role: profile.role,
                country: profile.country,
                phone: profile.phone,
                avatar: profile.avatar,
                companyId: profile.company_id,
                subscription: profile.subscription,
                favorites: profile.favorites,
                profileProgress: profile.profile_progress,
                addresses: profile.addresses || []
              };
              setUser(mappedUser);
            }
          } catch (e) {
            console.error('Error fetching profile in auth change:', e);
          } finally {
            if (mounted) setLoading(false);
          }
        } else {
          setUser(null);
          if (mounted) setLoading(false);
        }
      }
    });

    const messageChannel = supabase
      .channel('public:messages')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload) => {
        const newMessage = payload.new as any;
        setMessages(prev => {
          if (prev.some(m => m.id === newMessage.id)) return prev;
          return [...prev, {
            id: newMessage.id,
            senderId: newMessage.sender_id,
            receiverId: newMessage.receiver_id,
            senderName: newMessage.sender_name,
            orderId: newMessage.order_id,
            content: newMessage.content,
            timestamp: newMessage.timestamp,
            type: newMessage.type,
            read: newMessage.read
          }];
        });
      })
      .subscribe();

    const notifChannel = supabase
      .channel('public:notifications')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications' }, (payload) => {
        const n = payload.new as any;
        if (n.user_id === userRef.current?.id) {
          setNotifications(prev => {
            if (prev.some(notif => notif.id === n.id)) return prev;
            return [{
              id: n.id,
              userId: n.user_id,
              title: n.title,
              content: n.content,
              type: n.type,
              read: n.read,
              metadata: n.metadata,
              createdAt: n.created_at
            }, ...prev];
          });

          // Trigger Toast
          addToast({
            title: n.title,
            content: n.content,
            type: n.type as any
          });

          // Trigger Push Notification if enabled and user is transitaire
          if (userRef.current?.role === 'transitaire') {
            showPushNotification(n.title, {
              body: n.content,
              tag: n.id,
              data: n.metadata
            });
          }
        }
      })
      .subscribe();

    const orderFilter = userRef.current?.role === 'transitaire' && userRef.current?.companyId
      ? `company_id=eq.${userRef.current.companyId}`
      : undefined;

    const orderChannel = supabase
      .channel('public:orders')
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'orders',
        filter: orderFilter
      }, (payload) => {
        if (payload.eventType === 'INSERT') {
          const o = payload.new as any;
          setOrders(prev => {
            if (prev.some(order => order.id === o.id)) return prev;
            return [{
              id: o.id,
              clientId: o.client_id,
              clientName: o.client_name,
              clientPhone: o.client_phone,
              companyId: o.company_id,
              companyName: o.company_name,
              serviceId: o.service_id,
              serviceType: o.service_type,
              status: o.status,
              trackingNumber: o.tracking_number,
              paymentStatus: o.payment_status,
              createdAt: o.created_at,
              updatedAt: o.updated_at
            } as any, ...prev];
          });
        } else if (payload.eventType === 'UPDATE') {
          const o = payload.new as any;
          setOrders(prev => prev.map(order => order.id === o.id ? {
            ...order,
            status: o.status,
            paymentStatus: o.payment_status,
            updatedAt: o.updated_at
          } : order));
        }
      })
      .subscribe();

    const ticketChannel = supabase
      .channel('public:tickets')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tickets' }, (payload) => {
        if (payload.eventType === 'INSERT') {
          const t = payload.new as any;
          setTickets(prev => {
            if (prev.some(ticket => ticket.id === t.id)) return prev;
            return [{
              id: t.id,
              userId: t.user_id,
              subject: t.subject,
              content: t.content,
              status: t.status,
              priority: t.priority,
              category: t.category,
              createdAt: t.created_at,
              updatedAt: t.updated_at
            }, ...prev];
          });
        } else if (payload.eventType === 'UPDATE') {
          const t = payload.new as any;
          setTickets(prev => prev.map(ticket => ticket.id === t.id ? {
            ...ticket,
            status: t.status,
            updatedAt: t.updated_at
          } : ticket));
        }
      })
      .subscribe();

    const shipmentChannel = supabase
      .channel('public:shipments')
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'shipments',
        filter: orderFilter // Same filter logic applies for company_id
      }, (payload) => {
        if (payload.eventType === 'INSERT') {
          const s = payload.new as any;
          setShipments(prev => {
            if (prev.some(ship => ship.id === s.id)) return prev;
            return [{
              id: s.id,
              companyId: s.company_id,
              type: s.type,
              status: s.status,
              reference: s.reference,
              departureDate: s.departure_date,
              estimatedArrival: s.estimated_arrival,
              from: s.from_location,
              to: s.to_location,
              packageCount: s.package_count,
              capacity: s.capacity,
              orders: s.orders || []
            }, ...prev];
          });
        } else if (payload.eventType === 'UPDATE') {
          const s = payload.new as any;
          setShipments(prev => prev.map(ship => ship.id === s.id ? {
            ...ship,
            status: s.status,
            packageCount: s.package_count,
            capacity: s.capacity,
            orders: s.orders || []
          } : ship));
        }
      })
      .subscribe();

    return () => {
      mounted = false;
      clearTimeout(masterTimer);
      authSubscription.unsubscribe();
      supabase.removeChannel(messageChannel);
      supabase.removeChannel(notifChannel);
      supabase.removeChannel(orderChannel);
      supabase.removeChannel(ticketChannel);
      supabase.removeChannel(shipmentChannel);
    };
  }, []);

  const addTicket = async (ticket: any) => {
    if (!user) return;
    const { error } = await supabase.from('tickets').insert([{
      user_id: user.id,
      subject: ticket.subject,
      content: ticket.content,
      category: ticket.category,
      priority: ticket.priority
    }]);
    
    if (!error) {
      // Tickets are handled via realtime subscription for the list
    }
  };
  const addOrder = async (order: Order) => {
    try {
      const { error } = await supabase.from('orders').insert([{
        id: order.id,
        client_id: order.clientId,
        client_name: order.clientName,
        client_phone: order.clientPhone,
        client_phone2: order.clientPhone2,
        company_id: order.companyId,
        company_name: order.companyName,
        service_id: order.serviceId,
        service_type: order.serviceType,
        status: order.status,
        weight: order.weight,
        cbm: order.cbm,
        dimensions: order.dimensions,
        price: order.price,
        destination: order.destination,
        tracking_number: order.trackingNumber,
        description: order.description,
        qr_code: order.qrCode,
        departure_date: order.departureDate,
        estimated_arrival: order.estimatedArrival,
        payment_status: order.paymentStatus || 'unpaid'
      }]);

      if (error) throw error;
      
      setOrders(prev => [order, ...prev]);
      
      const { data: company } = await supabase.from('companies').select('owner_id').eq('id', order.companyId).single();
      if (company?.owner_id) {
        addNotification({
          userId: company.owner_id,
          title: "Nouvelle commande",
          content: `Vous avez reçu une nouvelle commande de ${order.clientName}.`,
          type: 'order',
          metadata: { orderId: order.id }
        });
      }
    } catch (error) {
      console.error("Error adding order:", error);
      throw error;
    }
  };

  const updateOrder = async (orderId: string, updates: Partial<Order>) => {
    try {
      const dbUpdates: any = { ...updates };
      if (updates.clientId) { dbUpdates.client_id = updates.clientId; delete dbUpdates.clientId; }
      if (updates.clientName) { dbUpdates.client_name = updates.clientName; delete dbUpdates.clientName; }
      if (updates.clientPhone) { dbUpdates.client_phone = updates.clientPhone; delete dbUpdates.clientPhone; }
      if (updates.companyId) { dbUpdates.company_id = updates.companyId; delete dbUpdates.companyId; }
      if (updates.companyName) { dbUpdates.company_name = updates.companyName; delete dbUpdates.companyName; }
      if (updates.serviceId) { dbUpdates.service_id = updates.serviceId; delete dbUpdates.serviceId; }
      if (updates.serviceType) { dbUpdates.service_type = updates.serviceType; delete dbUpdates.serviceType; }
      if (updates.trackingNumber) { dbUpdates.tracking_number = updates.trackingNumber; delete dbUpdates.trackingNumber; }
      if (updates.departureDate) { dbUpdates.departure_date = updates.departureDate; delete dbUpdates.departureDate; }
      if (updates.estimatedArrival) { dbUpdates.estimated_arrival = updates.estimatedArrival; delete dbUpdates.estimatedArrival; }
      if (updates.qrCode) { dbUpdates.qr_code = updates.qrCode; delete dbUpdates.qrCode; }
      if (updates.paymentStatus) { dbUpdates.payment_status = updates.paymentStatus; delete dbUpdates.paymentStatus; }
      if (updates.clientPhone2) { dbUpdates.client_phone2 = updates.clientPhone2; delete dbUpdates.clientPhone2; }
      if (updates.reviewed !== undefined) { dbUpdates.reviewed = updates.reviewed; delete dbUpdates.reviewed; }
      
      dbUpdates.updated_at = new Date().toISOString();

      const { error } = await supabase.from('orders').update(dbUpdates).eq('id', orderId);
      if (error) throw error;

      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, ...updates, updatedAt: dbUpdates.updated_at } : o));
      
      // Notify the client if status changed
      if (updates.status) {
        const order = orders.find(o => o.id === orderId);
        if (order) {
          const statusLabels: Record<string, string> = {
            'received': 'Reçu au dépôt',
            'loaded': 'Chargé pour expédition',
            'in_transit': 'En cours de transit',
            'arrived': 'Arrivé au pays de destination',
            'delivered': 'Livré',
            'problem': 'Signalé comme problématique',
            'pending': 'En attente'
          };
          
          const statusText = statusLabels[updates.status] || updates.status;
          
          addNotification({
            userId: order.clientId,
            title: "Mise à jour de votre colis",
            content: `Le statut de votre colis #${orderId} a été mis à jour : ${statusText}.`,
            type: 'order',
            metadata: { 
              orderId,
              newStatus: updates.status,
              trackingNumber: order.trackingNumber
            }
          });

          // If client cancelled, notify the transitaire owner
          if (updates.status === 'cancelled' && user?.role === 'client') {
            const { data: company } = await supabase.from('companies').select('owner_id').eq('id', order.companyId).single();
            if (company?.owner_id) {
              addNotification({
                userId: company.owner_id,
                title: "Commande annulée",
                content: `Le client ${order.clientName} a annulé sa commande #${orderId}.`,
                type: 'order',
                metadata: { orderId }
              });
            }
          }
        }
      }
    } catch (error) {
      console.error("Error updating order:", error);
      throw error;
    }
  };

  const addReview = async (review: Review) => {
    const { error } = await supabase.from('reviews').insert([{
      id: review.id,
      order_id: review.orderId,
      company_id: review.companyId,
      client_id: review.clientId,
      client_name: review.clientName,
      rating: review.rating,
      comment: review.comment,
      criteria: review.criteria
    }]);

    if (!error) {
      setReviews(prev => [review, ...prev]);
      updateOrder(review.orderId, { reviewed: true });
      
      const company = companies.find(c => c.id === review.companyId);
      if (company) {
        const newCount = company.reviewCount + 1;
        const newRating = ((company.rating * company.reviewCount) + review.rating) / newCount;
        const finalRating = Number(newRating.toFixed(1));
        
        await supabase.from('companies').update({
          rating: finalRating,
          review_count: newCount
        }).eq('id', company.id);

        setCompanies(prev => prev.map(c => 
          c.id === review.companyId ? { ...c, rating: finalRating, reviewCount: newCount } : c
        ));
      }
    }
  };

  const addMessage = async (message: Message) => {
    const { error } = await supabase.from('messages').insert([{
      id: message.id,
      sender_id: message.senderId,
      receiver_id: message.receiverId,
      sender_name: message.senderName,
      order_id: message.orderId,
      content: message.content,
      type: message.type,
      read: message.read,
      timestamp: message.timestamp
    }]);

    if (!error) {
      setMessages(prev => [...prev, message]);
      
      // Notify the receiver
      addNotification({
        userId: message.receiverId,
        title: "Nouveau message",
        content: `Vous avez reçu un message de ${message.senderName}.`,
        type: 'message',
        metadata: { orderId: message.orderId }
      });
    }
  };
  
  const markAsRead = async (senderId: string) => {
    const { error } = await supabase
      .from('messages')
      .update({ read: true })
      .eq('sender_id', senderId)
      .eq('receiver_id', user?.id || '');

    if (!error) {
      setMessages(prev => prev.map(m => 
        (m.senderId === senderId && m.receiverId === user?.id) ? { ...m, read: true } : m
      ));
    }
  };
  
  const updateSubscription = async (plan: string) => {
    if (user && user.role === 'transitaire') {
      const { error } = await supabase
        .from('profiles')
        .update({ subscription: plan })
        .eq('id', user.id);
      
      if (!error) setUser({ ...user, subscription: plan });
    }
  };

  const toggleFavorite = async (companyId: string) => {
    if (!user) return;
    const currentFavorites = user.favorites || [];
    const isFavorite = currentFavorites.includes(companyId);
    const newFavorites = isFavorite 
      ? currentFavorites.filter(id => id !== companyId)
      : [...currentFavorites, companyId];
    
    const { error } = await supabase
      .from('profiles')
      .update({ favorites: newFavorites })
      .eq('id', user.id);

    if (!error) setUser({ ...user, favorites: newFavorites });
  };

  const addShipment = async (shipment: Shipment) => {
    try {
      const { error } = await supabase.from('shipments').insert([{
        id: shipment.id,
        company_id: shipment.companyId,
        type: shipment.type,
        reference: shipment.reference,
        departure_date: shipment.departureDate,
        route: shipment.route,
        capacity: shipment.capacity,
        status: shipment.status,
        package_count: shipment.packageCount,
        order_ids: shipment.orders
      }]);

      if (error) throw error;
      setShipments(prev => [shipment, ...prev]);
    } catch (error) {
      console.error("Error adding shipment:", error);
      throw error;
    }
  };

  const updateShipment = async (shipmentId: string, updates: Partial<Shipment>) => {
    try {
      const dbUpdates: any = { ...updates };
      if (updates.companyId) { dbUpdates.company_id = updates.companyId; delete dbUpdates.companyId; }
      if (updates.departureDate) { dbUpdates.departure_date = updates.departureDate; delete dbUpdates.departureDate; }
      if (updates.packageCount) { dbUpdates.package_count = updates.packageCount; delete dbUpdates.packageCount; }
      if (updates.orders) { dbUpdates.order_ids = updates.orders; delete dbUpdates.orders; }

      const { error } = await supabase.from('shipments').update(dbUpdates).eq('id', shipmentId);
      if (error) throw error;

      setShipments(prev => prev.map(s => s.id === shipmentId ? { ...s, ...updates } : s));
      
      // Notify the owner if status changed
      if (updates.status) {
        const shipment = shipments.find(s => s.id === shipmentId);
        const { data: company } = await supabase.from('companies').select('owner_id').eq('id', shipment?.companyId).single();
        if (company?.owner_id) {
          const statusLabels: Record<string, string> = {
            'preparation': 'En préparation',
            'loaded': 'Chargé',
            'in_transit': 'En transit',
            'arrived': 'Arrivé',
            'completed': 'Terminé'
          };
          
          addNotification({
            userId: company.owner_id,
            title: "Mise à jour d'expédition",
            content: `L'expédition ${shipment?.reference || shipmentId} est passée au statut : ${statusLabels[updates.status] || updates.status}.`,
            type: 'system',
            metadata: { shipmentId }
          });
        }
      }
    } catch (error) {
      console.error("Error updating shipment:", error);
      throw error;
    }
  };

  const addNotification = async (notif: any) => {
    const targetUserId = notif.userId || user?.id; // Default to current user if not specified
    if (!targetUserId) return;

    const { data: newNotif, error } = await supabase
      .from('notifications')
      .insert([{
        user_id: targetUserId,
        title: notif.title,
        content: notif.content,
        type: notif.type || 'system',
        metadata: notif.metadata || {},
        read: false
      }])
      .select()
      .single();

    if (!error && newNotif) {
      if (newNotif.user_id === user?.id) {
        setNotifications(prev => [{
          id: newNotif.id,
          userId: newNotif.user_id,
          title: newNotif.title,
          content: newNotif.content,
          type: newNotif.type,
          read: newNotif.read,
          metadata: newNotif.metadata,
          createdAt: newNotif.created_at
        }, ...prev]);
      }
    }
  };

  const markNotificationAsRead = async (id: string) => {
    const { error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('id', id);
    
    if (!error) {
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    }
  };

  const markAllNotificationsAsRead = async () => {
    if (!user) return;
    const { error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('user_id', user.id);
    
    if (!error) {
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    }
  };

  const updateCompany = async (companyId: string, updates: Partial<Company>) => {
    // Transform to DB schema
    const dbUpdates: any = { ...updates };
    if (updates.addressChina) { dbUpdates.address_china = updates.addressChina; delete dbUpdates.addressChina; }
    if (updates.addressAfrica) { dbUpdates.address_africa = updates.addressAfrica; delete dbUpdates.addressAfrica; }
    if (updates.country) { dbUpdates.country = updates.country; delete dbUpdates.country; }
    if (updates.showTotalPackages) { dbUpdates.show_total_packages = updates.showTotalPackages; delete dbUpdates.showTotalPackages; }
    if (updates.showPrice) { dbUpdates.show_price = updates.showPrice; delete dbUpdates.showPrice; }
    if (updates.showReviews) { dbUpdates.show_reviews = updates.showReviews; delete dbUpdates.showReviews; }
    if (updates.pricingPolicy) { dbUpdates.pricing_policy = updates.pricingPolicy; delete dbUpdates.pricingPolicy; }
    
    dbUpdates.updated_at = new Date().toISOString();

    const { error } = await supabase.from('companies').update(dbUpdates).eq('id', companyId);
    
    if (!error) {
      setCompanies(prev => prev.map(c => {
        if (c.id === companyId) {
          const updatedCompany = { ...c, ...updates };
          
          if (user && user.companyId === companyId) {
            const calculateProgress = (comp: Company) => {
              let score = 0;
              if (comp.name) score += 10;
              if (comp.logo && !comp.logo.includes('ui-avatars')) score += 10;
              if (comp.banner) score += 5;
              if (comp.description && comp.description.length > 20) score += 15;
              if (comp.addressChina) score += 10;
              if (comp.addressAfrica) score += 10;
              if (comp.services && comp.services.length > 0) score += 15;
              if (comp.contact?.phone) score += 5;
              if (comp.contact?.email) score += 5;
              if (comp.contact?.whatsapp) score += 5;
              if (comp.gallery && comp.gallery.length >= 3) score += 5;
              if (comp.locations && (comp.locations.africa || comp.locations.china)) score += 5;
              return Math.min(score, 100);
            };
            const newProgress = calculateProgress(updatedCompany);
            // Update profile progress in Supabase too
            supabase.from('profiles').update({ profile_progress: newProgress }).eq('id', user.id);
            setUser({ ...user, profileProgress: newProgress });
          }
          
          return updatedCompany;
        }
        return c;
      }));
    }
  };

  const updateProfile = async (updates: Partial<User>) => {
    if (!user) return;
    
    // Transform to DB schema
    const dbUpdates: any = { ...updates };
    if (updates.profileProgress !== undefined) { 
      dbUpdates.profile_progress = updates.profileProgress; 
      delete dbUpdates.profileProgress; 
    }
    if (updates.companyId !== undefined) {
      dbUpdates.company_id = updates.companyId;
      delete dbUpdates.companyId;
    }

    const { error } = await supabase
      .from('profiles')
      .update(dbUpdates)
      .eq('id', user.id);

    if (!error) {
      setUser({ ...user, ...updates });
    } else {
      console.error('Error updating profile:', error);
      throw error;
    }
  };

  const addCompany = async (company: Company) => {
    const { error } = await supabase.from('companies').insert([{
      id: company.id,
      name: company.name,
      logo: company.logo,
      banner: company.banner,
      slogan: company.slogan,
      description: company.description,
      address_china: company.addressChina,
      address_africa: company.addressAfrica,
      country: company.country,
      countries: company.countries,
      verified: company.verified,
      rating: company.rating,
      review_count: company.reviewCount,
      services: company.services,
      gallery: company.gallery,
      total_packages: company.totalPackages,
      show_total_packages: company.showTotalPackages,
      status: company.status,
      show_price: company.showPrice,
      show_reviews: company.showReviews,
      contact: company.contact,
      style: company.style,
      locations: company.locations,
      pricing_policy: company.pricingPolicy,
      owner_id: user?.id,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }]);

    if (!error) {
      setCompanies(prev => [company, ...prev]);
      // Update user's companyId
      await updateProfile({ companyId: company.id });
    }
  };

  const deleteOrder = async (id: string) => {
    try {
      const { error } = await supabase.from('orders').delete().eq('id', id);
      if (error) throw error;
      setOrders(prev => prev.filter(o => o.id !== id));
    } catch (error) {
      console.error("Error deleting order:", error);
      throw error;
    }
  };

  const deleteShipment = async (id: string) => {
    try {
      const { error } = await supabase.from('shipments').delete().eq('id', id);
      if (error) throw error;
      setShipments(prev => prev.filter(s => s.id !== id));
    } catch (error) {
      console.error("Error deleting shipment:", error);
      throw error;
    }
  };

  const deleteAccount = async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      
      // 1. If Transitaire, we might want to handle their company
      if (user.role === 'transitaire' && user.companyId) {
        // Find if they are the owner
        const company = companies.find(c => c.id === user.companyId);
        if (company && company.ownerId === user.id) {
          // Instead of full deletion of company (which might have other members), 
          // we could just orphan it or delete if no other members.
          // For simplicity in this context: Delete if only 1 member (the current user)
          const { data: members } = await supabase
            .from('profiles')
            .select('id')
            .eq('company_id', user.companyId);
            
          if (members && members.length <= 1) {
            await supabase.from('companies').delete().eq('id', user.companyId);
          }
        }
      }
      
      // 2. Delete Profile
      const { error: profileError } = await supabase
        .from('profiles')
        .delete()
        .eq('id', user.id);
        
      if (profileError) throw profileError;
      
      // 3. Sign out
      await logout();
      
    } catch (error) {
      console.error("Error deleting account:", error);
      addToast({
        title: "Erreur",
        content: "Impossible de supprimer votre compte. Veuillez contacter le support.",
        type: "system"
      });
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const addToast = (toast: Omit<Toast, 'id'>) => {
    const id = Math.random().toString(36).substr(2, 9);
    const newToast = { ...toast, id };
    setToasts(prev => [...prev, newToast]);
    
    setTimeout(() => {
      removeToast(id);
    }, toast.duration || 5000);
  };

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const formatPrice = (price: number) => {
    if (currency === 'Euro (€)') {
      return (price / 655.957).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
    }
    if (currency === 'Dollar ($)') {
      return (price / 600).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
    }
    return price.toLocaleString('fr-FR') + ' FCFA';
  };

  const translations: Record<string, Record<string, string>> = {
    'Français (FR)': {
      'dashboard': 'Tableau de bord',
      'explorer': 'Explorer',
      'orders': 'Mes Colis',
      'messages': 'Messages',
      'profile': 'Paramètres',
      'logout': 'Déconnexion',
      'welcome': 'Bonjour',
      'active_shipment': 'Suivi Actif',
      'history': 'Historique',
      'favorites': 'Favoris',
      'new_order': 'Nouvel Envoi',
    },
    'English (US)': {
      'dashboard': 'Dashboard',
      'explorer': 'Explore',
      'orders': 'My Packages',
      'messages': 'Messages',
      'profile': 'Settings',
      'logout': 'Logout',
      'welcome': 'Hello',
      'active_shipment': 'Active Tracking',
      'history': 'History',
      'favorites': 'Favorites',
      'new_order': 'New Shipment',
    },
    'Español (ES)': {
      'dashboard': 'Panel',
      'explorer': 'Explorar',
      'orders': 'Mis Paquetes',
      'messages': 'Mensajes',
      'profile': 'Ajustes',
      'logout': 'Cerrar sesión',
      'welcome': 'Hola',
      'active_shipment': 'Seguimiento Activo',
      'history': 'Historial',
      'favorites': 'Favoritos',
      'new_order': 'Nuevo Envío',
    }
  };

  const t = (key: string) => {
    return translations[language]?.[key] || translations['Français (FR)'][key] || key;
  };

  const logout = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };


  const value = React.useMemo(() => ({
    user, setUser, companies, orders, messages, reviews, shipments, notifications, tickets,
    addOrder, updateOrder, addReview, addMessage, markAsRead, updateSubscription, toggleFavorite, 
    addShipment, updateShipment, addNotification, markNotificationAsRead, markAllNotificationsAsRead, 
    updateCompany, updateProfile, addCompany, deleteOrder, deleteShipment, deleteAccount, language, setLanguage, currency, setCurrency, formatPrice, t, logout, sidebarCollapsed, setSidebarCollapsed, loading,
    toasts, addToast, removeToast, addTicket, supabaseStatus
  }), [
    user, companies, orders, messages, reviews, shipments, notifications, tickets, loading, sidebarCollapsed, language, currency, toasts, supabaseStatus
  ]);

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within an AppProvider');
  return context;
};
