/**
 * Firebase Cloud Functions Template
 * 
 * This file contains templates for Firebase Cloud Functions that can be used
 * to send booking confirmation emails and generate PDF receipts.
 * 
 * To use these functions:
 * 1. Initialize Firebase Functions: firebase init functions
 * 2. Install dependencies in functions folder: npm install nodemailer jspdf
 * 3. Copy these functions to functions/index.js
 * 4. Deploy: firebase deploy --only functions
 */

const functions = require('firebase-functions');
const admin = require('firebase-admin');
const nodemailer = require('nodemailer');

admin.initializeApp();

// Configure your email service (Gmail example)
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: functions.config().email.user, // Set via: firebase functions:config:set email.user="your@gmail.com"
    pass: functions.config().email.pass, // Set via: firebase functions:config:set email.pass="your-app-password"
  },
});

/**
 * Send booking confirmation email
 * Triggered when a new booking is created
 */
exports.sendBookingConfirmation = functions.firestore
  .document('bookings/{bookingId}')
  .onCreate(async (snap, context) => {
    const booking = snap.data();
    const bookingId = context.params.bookingId;

    // Get turf details
    const turfDoc = await admin.firestore()
      .collection('turfs')
      .doc(booking.turfId)
      .get();
    
    const turf = turfDoc.data();

    // Email content
    const mailOptions = {
      from: '"TurfBook" <noreply@turfbook.com>',
      to: booking.userEmail,
      subject: 'Booking Confirmation - TurfBook',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #16a34a; color: white; padding: 20px; text-align: center; }
            .content { background: #f9f9f9; padding: 20px; }
            .booking-details { background: white; padding: 15px; margin: 20px 0; border-radius: 5px; }
            .detail-row { display: flex; justify-content: space-between; margin: 10px 0; }
            .label { font-weight: bold; }
            .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🏟️ Booking Confirmed!</h1>
            </div>
            <div class="content">
              <p>Hi ${booking.userName},</p>
              <p>Your turf booking has been confirmed. Here are your booking details:</p>
              
              <div class="booking-details">
                <h3>${turf.name}</h3>
                <div class="detail-row">
                  <span class="label">Booking ID:</span>
                  <span>${bookingId}</span>
                </div>
                <div class="detail-row">
                  <span class="label">Date:</span>
                  <span>${new Date(booking.date).toLocaleDateString()}</span>
                </div>
                <div class="detail-row">
                  <span class="label">Time:</span>
                  <span>${booking.startTime} - ${booking.endTime}</span>
                </div>
                <div class="detail-row">
                  <span class="label">Location:</span>
                  <span>${turf.location.address}</span>
                </div>
                <div class="detail-row">
                  <span class="label">Amount Paid:</span>
                  <span>₹${booking.totalAmount}</span>
                </div>
                <div class="detail-row">
                  <span class="label">Payment ID:</span>
                  <span>${booking.paymentId}</span>
                </div>
              </div>
              
              <p>Please arrive 10 minutes before your scheduled time.</p>
              <p>If you have any questions, feel free to contact us.</p>
              
              <p>Best regards,<br>TurfBook Team</p>
            </div>
            <div class="footer">
              <p>© 2024 TurfBook. All rights reserved.</p>
              <p>This is an automated email. Please do not reply.</p>
            </div>
          </div>
        </body>
        </html>
      `,
    };

    try {
      await transporter.sendMail(mailOptions);
      console.log('Booking confirmation email sent to:', booking.userEmail);
      return null;
    } catch (error) {
      console.error('Error sending email:', error);
      return null;
    }
  });

/**
 * Generate and send PDF receipt
 * Can be triggered via HTTP request or Firestore trigger
 */
exports.generateReceipt = functions.https.onCall(async (data, context) => {
  // Verify authentication
  if (!context.auth) {
    throw new functions.https.HttpsError(
      'unauthenticated',
      'User must be authenticated to generate receipt'
    );
  }

  const { bookingId } = data;

  try {
    // Get booking details
    const bookingDoc = await admin.firestore()
      .collection('bookings')
      .doc(bookingId)
      .get();

    if (!bookingDoc.exists) {
      throw new functions.https.HttpsError('not-found', 'Booking not found');
    }

    const booking = bookingDoc.data();

    // Get turf details
    const turfDoc = await admin.firestore()
      .collection('turfs')
      .doc(booking.turfId)
      .get();
    
    const turf = turfDoc.data();

    // Here you would use jsPDF or react-pdf to generate the PDF
    // For simplicity, we're just returning the data
    // In a real implementation, you would:
    // 1. Generate PDF using jsPDF
    // 2. Upload to Firebase Storage
    // 3. Return download URL

    return {
      success: true,
      receipt: {
        bookingId,
        turfName: turf.name,
        date: booking.date,
        time: `${booking.startTime} - ${booking.endTime}`,
        amount: booking.totalAmount,
        paymentId: booking.paymentId,
      },
    };
  } catch (error) {
    console.error('Error generating receipt:', error);
    throw new functions.https.HttpsError('internal', 'Failed to generate receipt');
  }
});

/**
 * Clean up expired bookings
 * Runs daily to update booking status
 */
exports.updateExpiredBookings = functions.pubsub
  .schedule('0 0 * * *') // Runs every day at midnight
  .timeZone('Asia/Kolkata')
  .onRun(async (context) => {
    const now = new Date();
    const today = now.toISOString().split('T')[0];

    // Get all confirmed bookings with past dates
    const snapshot = await admin.firestore()
      .collection('bookings')
      .where('status', '==', 'confirmed')
      .where('date', '<', today)
      .get();

    const batch = admin.firestore().batch();

    snapshot.docs.forEach((doc) => {
      batch.update(doc.ref, { status: 'completed' });
    });

    await batch.commit();
    console.log(`Updated ${snapshot.size} expired bookings to completed`);
    return null;
  });

/**
 * Send reminder emails
 * Sends reminder 24 hours before booking
 */
exports.sendBookingReminder = functions.pubsub
  .schedule('0 10 * * *') // Runs every day at 10 AM
  .timeZone('Asia/Kolkata')
  .onRun(async (context) => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowDate = tomorrow.toISOString().split('T')[0];

    // Get all bookings for tomorrow
    const snapshot = await admin.firestore()
      .collection('bookings')
      .where('status', '==', 'confirmed')
      .where('date', '==', tomorrowDate)
      .get();

    const emailPromises = snapshot.docs.map(async (doc) => {
      const booking = doc.data();

      const mailOptions = {
        from: '"TurfBook" <noreply@turfbook.com>',
        to: booking.userEmail,
        subject: 'Booking Reminder - Tomorrow',
        html: `
          <h2>Reminder: Your turf booking is tomorrow!</h2>
          <p>Hi ${booking.userName},</p>
          <p>This is a reminder that you have a booking at <strong>${booking.turfName}</strong> tomorrow.</p>
          <p><strong>Date:</strong> ${new Date(booking.date).toLocaleDateString()}</p>
          <p><strong>Time:</strong> ${booking.startTime} - ${booking.endTime}</p>
          <p>See you there!</p>
        `,
      };

      return transporter.sendMail(mailOptions);
    });

    await Promise.all(emailPromises);
    console.log(`Sent ${snapshot.size} reminder emails`);
    return null;
  });

// Export all functions
module.exports = {
  sendBookingConfirmation: exports.sendBookingConfirmation,
  generateReceipt: exports.generateReceipt,
  updateExpiredBookings: exports.updateExpiredBookings,
  sendBookingReminder: exports.sendBookingReminder,
};
