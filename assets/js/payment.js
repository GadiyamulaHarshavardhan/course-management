const initPayment = () => {
  const container = document.querySelector('[data-payment]');
  if (!container) return;

  const env = window.INDEX0_ENV || {};
  const apiBase = (env.API_BASE_URL || '').replace(/\/$/, '');
  const supabase = window.index0Supabase;

  const programEl = document.querySelector('[data-payment-program]');
  const typeEl = document.querySelector('[data-payment-type]');
  const priceEl = document.querySelector('[data-payment-price]');
  const statusEl = document.querySelector('[data-payment-status]');
  const button = document.querySelector('[data-payment-button]');

  const setStatus = (message, tone) => {
    if (!statusEl) return;
    statusEl.textContent = message;
    statusEl.dataset.tone = tone || 'info';
  };

  const formatType = (value) => {
    if (!value) return 'Program';
    return value.charAt(0).toUpperCase() + value.slice(1);
  };

  const formatPrice = (value) => {
    const price = Number(value || 0);
    if (!price) return 'Free';
    return `₹${price.toLocaleString('en-IN')}`;
  };

  const programIdFromUrl = new URLSearchParams(window.location.search).get('program_id');
  const programId = programIdFromUrl || localStorage.getItem('index0_checkout_program');

  if (!apiBase || !supabase) {
    setStatus('Payment page is not configured. Update assets/js/env.js.', 'error');
    return;
  }

  if (!programId) {
    setStatus('Missing program selection. Return to the catalog.', 'error');
    button.disabled = true;
    return;
  }

  const run = async () => {
    const { data } = await supabase.auth.getSession();
    const session = data?.session;

    if (!session) {
      localStorage.setItem('index0_checkout_program', programId);
      window.location.href = `login.html?next=${encodeURIComponent('payment.html')}`;
      return;
    }

    try {
      const response = await fetch(`${apiBase}/programs/${encodeURIComponent(programId)}`);
      if (!response.ok) {
        throw new Error('Program not found.');
      }
      const payload = await response.json();
      const program = payload.program;

      if (programEl) programEl.textContent = program.name;
      if (typeEl) typeEl.textContent = `${formatType(program.program_type)} | ${program.program_code}`;
      if (priceEl) priceEl.textContent = formatPrice(program.price_inr);

      if (Number(program.price_inr || 0) === 0) {
        button.textContent = 'Enroll for Free';
      }

      button.addEventListener('click', async () => {
        button.disabled = true;
        setStatus('Preparing checkout...', 'info');

        if (Number(program.price_inr || 0) === 0) {
          try {
            const enrollResponse = await fetch(`${apiBase}/enrollments`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${session.access_token}`
              },
              body: JSON.stringify({ program_id: program.id })
            });

            const enrollPayload = await enrollResponse.json();
            if (!enrollResponse.ok) {
              throw new Error(enrollPayload.detail || 'Unable to enroll');
            }

            setStatus('Enrollment confirmed.', 'success');
            localStorage.removeItem('index0_checkout_program');
            window.location.href = 'student/dashboard.html';
          } catch (error) {
            setStatus(error.message || 'Enrollment failed.', 'error');
            button.disabled = false;
          }
          return;
        }

        try {
          const orderResponse = await fetch(`${apiBase}/payments/orders`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${session.access_token}`
            },
            body: JSON.stringify({ program_id: program.id })
          });

          const orderPayload = await orderResponse.json();
          if (!orderResponse.ok) {
            throw new Error(orderPayload.detail || 'Unable to start payment');
          }

          const options = {
            key: orderPayload.key_id,
            amount: orderPayload.amount,
            currency: orderPayload.currency,
            name: 'Index0',
            description: program.name,
            order_id: orderPayload.order_id,
            prefill: {
              email: session.user?.email || ''
            },
            handler: async (response) => {
              try {
                const verifyResponse = await fetch(`${apiBase}/payments/verify`, {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${session.access_token}`
                  },
                  body: JSON.stringify({
                    order_id: response.razorpay_order_id,
                    payment_id: response.razorpay_payment_id,
                    signature: response.razorpay_signature
                  })
                });

                const verifyPayload = await verifyResponse.json();
                if (!verifyResponse.ok) {
                  throw new Error(verifyPayload.detail || 'Payment verification failed');
                }

                setStatus('Payment verified. Enrollment activated.', 'success');
                localStorage.removeItem('index0_checkout_program');
                window.location.href = 'student/dashboard.html';
              } catch (error) {
                setStatus(error.message || 'Payment verification failed.', 'error');
                button.disabled = false;
              }
            }
          };

          const rzp = new Razorpay(options);
          rzp.on('payment.failed', (event) => {
            setStatus(event.error?.description || 'Payment failed.', 'error');
            button.disabled = false;
          });
          rzp.open();
        } catch (error) {
          setStatus(error.message || 'Unable to initiate payment.', 'error');
          button.disabled = false;
        }
      });

      setStatus('Ready for payment.', 'success');
    } catch (error) {
      setStatus(error.message || 'Unable to load program.', 'error');
      button.disabled = true;
    }
  };

  run();
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initPayment);
} else {
  initPayment();
}

