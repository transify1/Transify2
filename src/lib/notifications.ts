
export const getNotificationPermission = () => {
  if (!('Notification' in window)) return 'denied';
  return Notification.permission;
};

export const requestNotificationPermission = async () => {
  if (!('Notification' in window)) {
    console.warn('Ce navigateur ne supporte pas les notifications de bureau');
    return false;
  }

  if (Notification.permission === 'granted') {
    return true;
  }

  if (Notification.permission !== 'denied') {
    const permission = await Notification.requestPermission();
    return permission === 'granted';
  }

  return false;
};

export const showPushNotification = (title: string, options?: NotificationOptions) => {
  if (!('Notification' in window) || Notification.permission !== 'granted') {
    return;
  }

  // Si le document est visible, on peut choisir de ne pas montrer la notification native
  // ou de la montrer quand même pour l'attention si l'utilisateur est sur un autre onglet.
  const notification = new Notification(title, {
    icon: '/logo.png', // Assurez-vous d'avoir une icône si possible
    badge: '/logo.png',
    ...options,
  });

  notification.onclick = (event) => {
    event.preventDefault();
    window.focus();
    notification.close();
  };

  return notification;
};
