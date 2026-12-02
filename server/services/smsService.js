import axios from 'axios';

export const sendSMS = async (phone, message) => {
  try {
    if (!phone) {
      console.warn('⚠️ SMS Skipped: Recipient phone number is missing.');
      return { success: false, error: 'Missing phone number' };
    }

    const phoneNumber = String(phone).trim();

    // AfroMessage payload: rely purely on 'from' (Identifier ID) 
    // without forcing a conflicting 'sender' string name.
    const payload = {
      to: phoneNumber, 
      message: message,
      from: process.env.AFROMESSAGE_IDENTIFIER_ID
    };

    const response = await axios.post('https://api.afromessage.com/api/send', payload, {
      headers: {
        'Authorization': `Bearer ${process.env.AFROMESSAGE_TOKEN}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }
    });

    console.log(`📱 AfroMessage SMS successfully dispatched to ${phoneNumber}:`, response.data);
    return { success: true, data: response.data };
  } catch (error) {
    console.error('❌ AfroMessage Error Status:', error.response?.status);
    console.error('❌ AfroMessage Error Data:', error.response?.data || error.message);
    return { success: false, error: error.message };
  }
  
};