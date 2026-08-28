const Order = require("../model/Order");
const User = require("../model/User");
const sendEmail = require("../utils/sendEmail");

const addOrderItems = async (req, res) => {
  try {
    const { items, totalAmount, address, paymentId } = req.body;
    if (items && items.length === 0) {
      return res.status(400).json({ message: "No order items" });
    } else {
      const order = new Order({
        userId: req.user._id,
        items,
        totalAmount,
        address,
        paymentId,
      });
      const createdOrder = await order.save();

      // Send Order Confirmation Email
      const message = `
        <h2>Order Confirmation</h2>
        <p>Hello ${req.user.name},</p>
        <p>Your order has been successfully placed! Order ID: <strong>${createdOrder._id}</strong></p>
        <p>Total Amount Paid: ₹${Number(totalAmount).toFixed(2)}</p>
        <p>It will be shipped to: ${address.street}, ${address.city}</p>
        <p>Thank you for shopping with ShopNest!</p>
      `;

      await sendEmail({
        email: req.user.email,
        subject: "ShopNest - Order Confirmation",
        message,
      });

      res.status(201).json(createdOrder);
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.user._id });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getOrders = async (req, res) => {
  try {
    const orders = await Order.find({}).populate("userId", "id name");
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateOrderStatus = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (order) {
      const previousStatus = order.status;
      order.status = req.body.status || order.status;
      const updatedOrder = await order.save();

      if (previousStatus !== "Shipped" && updatedOrder.status === "Shipped") {
        const user = await User.findById(order.userId).select("name email");
        if (user) {
          sendEmail({
            email: user.email,
            subject: "ShopNest - Your Order Has Shipped",
            message: `
              <h2>Your ShopNest order has shipped</h2>
              <p>Hello ${user.name},</p>
              <p>Your order <strong>${updatedOrder._id}</strong> is on its way.</p>
              <p>Total amount: ₹${Number(updatedOrder.totalAmount).toFixed(2)}</p>
              <p>Thank you for shopping with ShopNest!</p>
            `
          });
        }
      }
      res.json(updatedOrder);
    } else {
      res.status(404).json({ message: "Order not found" });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { addOrderItems, getMyOrders, getOrders, updateOrderStatus };
