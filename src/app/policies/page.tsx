export const metadata = { title: "Policies" };
export default function Page() {
  return (
    <div className="narrow">
      <h1>Policies</h1>
      <section className="glass box info">
        <h2>Payment</h2>
        <p>
          We accept prepaid orders by UPI only. We’ll share the details on
          WhatsApp after confirming your order. We don’t offer cash on delivery.
        </p>
        <h2>Delivery</h2>
        <p>
          We deliver within Punjab only. Orders ship within a week of payment.
          We’ll send a tracking update on WhatsApp.
        </p>
        <h2>Exchanges</h2>
        <p>
          We offer exchanges only for a wrong size or a defective piece. Message
          us on WhatsApp with a photo within 7 days of delivery. Please keep the
          tags on. We don’t offer refunds for a change of mind.
        </p>
        <h2>Order changes</h2>
        <p>
          To change or cancel your order, message us on WhatsApp before it
          ships.
        </p>
      </section>
    </div>
  );
}
