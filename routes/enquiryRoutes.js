
const express = require('express');
const router = express.Router();

const Enquiry = require('../models/Enquiry');
const createTransporter = require('../config/email');

router.post('/', async (req, res) => {
  try {
    const { name, mobile, email, course, message } = req.body;

    // Step 1: Save enquiry in MongoDB
    const newEnquiry = new Enquiry({
      name,
      mobile,
      email,
      course,
      message
    });

    await newEnquiry.save();

    // Step 2: Send email notification
    try {
      const transporter = createTransporter();

      await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: process.env.EMAIL_TO,
        replyTo: email,
        subject: `New Enquiry from ${name} - ${course}`,
        text: `
New enquiry received on Codify Institute website.

Name: ${name}
Mobile: ${mobile}
Email: ${email}
Course: ${course}
Message: ${message || 'No message provided'}
        `
      });

      console.log('Enquiry email sent successfully.');

    } catch (emailError) {
      console.error('Email sending failed:', emailError.message);
    }

    // Step 3: Send success response
    res.status(201).json({
      success: true,
      message: 'Enquiry submitted successfully!'
    });

  } catch (error) {
    console.error('Enquiry Error:', error);

    res.status(500).json({
      success: false,
      message: 'Failed to submit enquiry.'
    });
  }
});

module.exports = router;
