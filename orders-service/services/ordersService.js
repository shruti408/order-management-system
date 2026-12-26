const db = require('../config/db');
const cloudinary = require('../config/cloudinary');
const { v4: uuidv4 } = require('uuid');
const stream = require('stream');
const { Resend } = require('resend');
const resend = new Resend(process.env.RESEND_API_KEY);


// Helper to stream multer buffer to Cloudinary
const uploadBufferToCloudinary = (fileBuffer, fileName) => {
    return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
            {
                folder: 'invoices',
                public_id: fileName,
                resource_type: 'auto'
            },
            (error, result) => {
                if (error) return reject(error);
                resolve(result);
            }
        );

        const bufferStream = new stream.PassThrough();
        bufferStream.end(fileBuffer);
        bufferStream.pipe(uploadStream);
    });
};

const createOrder = async (customerName, orderAmount, invoiceFile) => {
    const orderId = uuidv4();
    const orderDate = new Date().toISOString().slice(0, 19).replace('T', ' ');
    let invoiceFileUrl = null;

    if (invoiceFile) {
        const uploadResult = await uploadBufferToCloudinary(invoiceFile.buffer, orderId);
        invoiceFileUrl = uploadResult.secure_url;
        console.log('Uploaded to Cloudinary:', invoiceFileUrl);
    }

    const [result] = await db.query(
        'INSERT INTO orders (orderId, customerName, orderAmount, orderDate, invoiceFileUrl) VALUES (?, ?, ?, ?, ?)',
        [orderId, customerName, orderAmount, orderDate, invoiceFileUrl]
    );

    if (result.affectedRows > 0) {
        // Send order confirmation email
        try {
            await resend.emails.send({
                from: 'Order Management System <onboarding@resend.dev>',
                to: process.env.NOTIFY_EMAIL,
                subject: `New Order Created: #${orderId.slice(0, 8)}`,
                html: `
            <h2>Order Created Successfully</h2>
            <p><strong>Order ID:</strong> ${orderId}</p>
            <p><strong>Customer Name:</strong> ${customerName}</p>
            <p><strong>Order Amount:</strong> ₹${orderAmount}</p>
            ${invoiceFileUrl ? `<p><a href="${invoiceFileUrl}">View Invoice PDF</a></p>` : ''}
        `
            });


            console.log('Order notification email sent via Resend');

            if (error) {
                console.error('Resend API error:', error);
            } else {
                console.log('Resend email queued successfully:', data);
            }
        } catch (emailError) {
            console.error('Order saved, but email notification failed:', emailError.message);
        }
        const createdOrder = {
            $id: orderId,
            orderId,
            customerName,
            orderAmount,
            orderDate,
            invoiceFileUrl
        };
        console.log(createdOrder, 'order created successfully');
        return createdOrder;
    }

    return null;
};

const getOrderById = async (orderId) => {
    try {
        const [rows] = await db.query(
            'SELECT orderId AS `$id`, orders.* FROM orders WHERE orderId = ?',
            [orderId]
        );
        return rows[0] || null;
    } catch (error) {
        console.error('Error fetching order by ID:', error);
        return null;
    }
};

const getAllOrders = async () => {
    try {
        const [rows] = await db.query(
            'SELECT orderId AS `$id`, orders.* FROM orders ORDER BY orderDate DESC'
        );
        return rows;
    } catch (error) {
        console.error('Error fetching orders:', error);
        return null;
    }
};

const getFileById = async (fileId) => {
    try {
        const [rows] = await db.query(
            'SELECT invoiceFileUrl FROM orders WHERE orderId = ?',
            [fileId]
        );
        const fileUrl = rows[0]?.invoiceFileUrl;
        if (!fileUrl) return null;

        // Fetch the PDF bytes from Cloudinary so your existing route still returns a Buffer
        const response = await fetch(fileUrl);
        if (!response.ok) return null;

        const arrayBuffer = await response.arrayBuffer();
        return Buffer.from(arrayBuffer);
    } catch (error) {
        console.error('Error fetching file from Cloudinary:', error);
        return null;
    }
};

module.exports = {
    createOrder,
    getOrderById,
    getAllOrders,
    getFileById
};
