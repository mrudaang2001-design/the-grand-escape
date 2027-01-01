
const SUPABASE_URL = "https://dtbogremgaikopoyszym.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_0aFJHXSsq9dDXera1LZQbg_Nux0lS5_";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);

console.log("Supabase connection setup complete!");

const form = document.getElementById("reservation-form");
const checkInInput = document.getElementById("checkin");
const checkOutInput = document.getElementById("checkout");
const guestsInput = document.getElementById("guests");
const roomInput = document.getElementById("room");
const paymentInput = document.getElementById("payment-method");
const message = document.getElementById("booking-message");

function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

async function loadAvailableRooms() {
    const checkIn = checkInInput.value;
    const checkOut = checkOutInput.value;
    const guests = Number(guestsInput.value);

    roomInput.innerHTML = '<option value="">Select a room</option>';

    if (!checkIn || !checkOut || !guests) {
        message.textContent = "Please select dates and guests.";
        return;
    }

    if (checkOut <= checkIn) {
        message.textContent = "Check-out must be after check-in.";
        return;
    }

    message.textContent = "Checking availability...";

    const { data, error } = await supabaseClient.rpc(
        "check_room_availability",
        {
            p_check_in: checkIn,
            p_check_out: checkOut,
            p_guests: guests
        }
    );

    if (error) {
        console.error(error);
        message.textContent = "Unable to check availability.";
        return;
    }

    if (!data || data.length === 0) {
        message.textContent = "No rooms available for these dates.";
        return;
    }

    data.forEach((room) => {
        const option = document.createElement("option");
        option.value = room.room_id;
        option.textContent =
            `${room.room_category} - Room ${room.room_number} - ₹${room.price_per_night}/night`;
        roomInput.appendChild(option);
    });

    message.textContent = `${data.length} available room(s) found!`;
}

checkInInput.addEventListener("change", () => {
    checkOutInput.min = checkInInput.value || formatDate(new Date());
    loadAvailableRooms();
});

checkOutInput.addEventListener("change", loadAvailableRooms);
guestsInput.addEventListener("change", loadAvailableRooms);

const today = formatDate(new Date());
checkInInput.min = today;
checkOutInput.min = today;

form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const button = form.querySelector('button[type="submit"]');

    const customerName = document.getElementById("guest-name").value.trim();
    const customerEmail = document.getElementById("guest-email").value.trim();
    const customerPhone = document.getElementById("guest-phone").value.trim();

    if (!roomInput.value) {
        message.textContent = "Please select an available room.";
        return;
    }

    if (!checkInInput.value || !checkOutInput.value ||
        checkOutInput.value <= checkInInput.value) {
        message.textContent = "Please select valid booking dates.";
        return;
    }

    const paymentMethod = paymentInput.value;

    // Online payment will be enabled after payment verification is integrated.
    if (paymentMethod === "online") {
        message.textContent =
            "Online payment is not available yet. Please choose Pay at Hotel.";
        return;
    }

    if (paymentMethod !== "pay_at_hotel") {
        message.textContent = "Please choose a payment method.";
        return;
    }

    button.disabled = true;
    button.textContent = "Creating reservation...";
    message.textContent = "Processing your reservation...";

    try {
        const { data, error } = await supabaseClient.functions.invoke(
            "create-booking",
            {
                body: {
                    room_id: roomInput.value,
                    customer_name: customerName,
                    customer_email: customerEmail,
                    customer_phone: customerPhone,
                    check_in: checkInInput.value,
                    check_out: checkOutInput.value,
                    guests: Number(guestsInput.value),
                    payment_method: paymentMethod
                }
            }
        );

        if (error) {
            throw error;
        }

        if (!data || !data.success || !data.booking) {
            throw new Error(data?.error || "Booking could not be created.");
        }

        message.innerHTML = "";

const title = document.createElement("h3");
title.className = "confirmation-title";
title.textContent = "Your Escape Awaits!";

const details = [
    `Booking reference: ${data.booking.booking_reference}`,
    `Room: ${roomInput.options[roomInput.selectedIndex].textContent}`,
    `Check-in: ${checkInInput.value}`,
    `Check-out: ${checkOutInput.value}`,
    `Guests: ${guestsInput.value}`,
    `Total amount: ₹${data.booking.total_amount}`,
    "Payment method: Pay at Hotel",
    `Booking status: ${data.booking.booking_status}`
];

message.appendChild(title);

details.forEach((detail) => {
    const line = document.createElement("p");
    line.textContent = detail;
    message.appendChild(line);
});

        form.reset();
        roomInput.innerHTML = '<option value="">Select a room</option>';

    } catch (error) {
        console.error("Booking submission error:", error);
        message.textContent =
            error.message || "Something went wrong. Please try again.";
    } finally {
        button.disabled = false;
        button.textContent = "Request Reservation";
    }
});
