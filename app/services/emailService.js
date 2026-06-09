import Constants from 'expo-constants';

// Service d'envoi d'email avec Resend API via fetch
// Récupérer les variables d'environnement depuis app.config.js
const getConfig = () => {
  return Constants.expoConfig?.extra || {};
};

// Générer un code de vérification à 6 chiffres
export const generateVerificationCode = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Send verification email using fetch API (no SDK needed)
export const sendVerificationEmail = async (email, code) => {
  // Pour le développement/test, on affiche le code dans la console
  console.log('=== CODE DE VÉRIFICATION ===');
  console.log('Email:', email);
  console.log('Code:', code);
  console.log('===========================');
  
  const config = getConfig();
  const apiKey = config.resendApiKey;
  
  if (!apiKey) {
    console.error('❌ RESEND_API_KEY not configured in app.config.js');
    return { success: false, error: 'Email service not configured. Please set RESEND_API_KEY in .env file' };
  }
  
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },

      body: JSON.stringify({
        from: 'Africsales <noreply@africsales.com>',
        to: email,
        subject: 'Confirmation d\'inscription AfriSales',
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
          </head>
          <body style="margin: 0; padding: 0; background-color: #f4f4f4; font-family: Arial, sans-serif;">
            <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
              <tr>
                <td align="center" style="padding: 40px 0;">
                  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 600px; background-color: #ffffff; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
                    <tr>
                      <td style="background-color: #DC2626; padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
                        <h1 style="color: #ffffff; margin: 0; font-size: 28px;">AfriSales</h1>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding: 40px 30px;">
                        <h2 style="color: #1f2937; margin: 0 0 20px 0; font-size: 24px;">Vérifiez votre identité</h2>
                        <p style="color: #6b7280; font-size: 16px; line-height: 24px; margin: 0 0 30px 0;">
                          Merci de vous être inscrit à AfriSales. Pour finaliser votre inscription, veuillez entrer le code de vérification ci-dessous :
                        </p>
                        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
                          <tr>
                            <td align="center" style="background-color: #f3f4f6; border-radius: 10px; padding: 20px;">
                              <span style="font-size: 36px; font-weight: bold; color: #DC2626; letter-spacing: 8px; font-family: monospace;">${code}</span>
                            </td>
                          </tr>
                        </table>
                        <p style="color: #6b7280; font-size: 14px; line-height: 24px; margin: 30px 0 0 0;">
                          Ce code expire dans 10 minutes. Vous l'avez demandé pour créer votre compte.
                        </p>
                        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
                        <p style="color: #9ca3af; font-size: 12px; margin: 0;">
                          Si vous n'avez pas demandé ce code, ignorez ce message.
                        </p>
                      </td>
                    </tr>
                    <tr>
                      <td style="background-color: #f9fafb; padding: 20px; text-align: center; border-radius: 0 0 10px 10px;">
                        <p style="color: #9ca3af; font-size: 12px; margin: 0;">© 2024 AfriSales. Tous droits réservés.</p>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </body>
          </html>
        `
      })
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('❌ Resend API Error:', data);
      return { 
        success: false, 
        error: data?.message || 'Failed to send verification email. Please try again.' 
      };
    }

    console.log('✅ Verification email sent successfully');
    return { success: true, data };
  } catch (error) {
    console.error('❌ Error sending verification email:', error);
    return { 
      success: false, 
      error: error.message || 'Network error while sending verification email. Please check your connection.' 
    };
  }
};

// Envoyer les informations d'un nouvel utilisateur à l'administrateur
export const sendNewUserAlertToAdmin = async (userData) => {
  console.log('=== ALERTE INSCRIPTION ADMIN ===');
  console.log('UserData:', userData);
  console.log('================================');

  const config = getConfig();
  const apiKey = config.resendApiKey;
  const adminEmail = config.adminEmail;
  
  if (!apiKey) {
    console.error('❌ RESEND_API_KEY not configured');
    return { success: false, error: 'Email service not configured' };
  }
  
  if (!adminEmail) {
    console.error('❌ ADMIN_EMAIL not configured');
    return { success: false, error: 'Admin email not configured' };
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        from: 'Africsales <noreply@africsales.com>',
        to: adminEmail,
        subject: 'Nouvelle Inscription - AfriSales',
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
          </head>
          <body style="font-family: Arial, sans-serif; padding: 20px; color: #1f2937;">
            <h2 style="color: #DC2626;">🎉 Nouvelle Inscription sur AfriSales</h2>
            <p>Un nouvel utilisateur vient de s'inscrire. Voici ses informations :</p>
            <table cellpadding="8" cellspacing="0" style="border-collapse: collapse; width: 100%; max-width: 500px; margin-top: 20px;">
              <tr style="background-color: #f3f4f6;">
                <td style="border: 1px solid #d1d5db; font-weight: bold; width: 150px;">Nom</td>
                <td style="border: 1px solid #d1d5db;">${userData.nom || 'N/A'}</td>
              </tr>
              <tr>
                <td style="border: 1px solid #d1d5db; font-weight: bold;">Prénom</td>
                <td style="border: 1px solid #d1d5db;">${userData.prenom || 'N/A'}</td>
              </tr>
              <tr style="background-color: #f3f4f6;">
                <td style="border: 1px solid #d1d5db; font-weight: bold;">Email</td>
                <td style="border: 1px solid #d1d5db;"><strong>${userData.email}</strong></td>
              </tr>
              <tr>
                <td style="border: 1px solid #d1d5db; font-weight: bold;">Numéro WhatsApp</td>
                <td style="border: 1px solid #d1d5db;">${userData.whatsapp || 'N/A'}</td>
              </tr>
              <tr style="background-color: #f3f4f6;">
                <td style="border: 1px solid #d1d5db; font-weight: bold;">Code Parrainage</td>
                <td style="border: 1px solid #d1d5db;"><code>${userData.referralCode}</code></td>
              </tr>
              <tr>
                <td style="border: 1px solid #d1d5db; font-weight: bold;">Parrainé par</td>
                <td style="border: 1px solid #d1d5db;">${userData.referredBy || 'Aucun (inscription directe)'}</td>
              </tr>
              <tr style="background-color: #f3f4f6;">
                <td style="border: 1px solid #d1d5db; font-weight: bold;">Date</td>
                <td style="border: 1px solid #d1d5db;">${new Date().toLocaleString('fr-FR')}</td>
              </tr>
            </table>
            <p style="margin-top: 30px; font-size: 12px; color: #9ca3af;">© 2024 AfriSales. Notification administrative automatique.</p>
          </body>
          </html>
        `
      })
    });

    const data = await response.json();
    
    if (!response.ok) {
      console.error('❌ Failed to send admin alert:', data);
      return { 
        success: false, 
        error: data?.message || 'Failed to send admin notification' 
      };
    }

    console.log('✅ Admin alert sent successfully to:', adminEmail);
    return { success: true, data };
  } catch (error) {
    console.error('❌ Error sending admin alert email:', error);
    return { 
      success: false, 
      error: error.message || 'Network error while notifying admin' 
    };
  }
};

