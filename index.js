const express = require('express');
const axios = require('axios');
const app = express();
const respuestas = require('./respuestas.json');

app.use(express.json());

// ✅ TOKEN DE FACEBOOK (Asegúrate de poner el de la nueva página si cambiaste, o usa este si es el mismo)
const PAGE_ACCESS_TOKEN = "EAApUKgVibjEBQ39ZCQ45oZB8ZAGigdZBo3OeIwLb2CQCfTNay3BZCdnVMOVZB0k6LyzNHMj0BtZCd0iOcFBmgWJG9ZAFdkGPIlSfZB8xVWwjucSh6hxQ27ZC601gDdunrfNjRK7kcZCPDqLgQbom5z8fPQo7D3aTQXh4iB9ds0cFzBxrWZAZALcz0NWLzwcfNUqdIFRYJi3wiJVoFl2ZA1iisHtKKNbAQZD";

// --- VERIFICACIÓN PARA FACEBOOK ---
app.get('/webhook', (req, res) => {
    const VERIFY_TOKEN = "mi_token_secreto_123"; 
    
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];

    if (mode && token) {
        if (mode === 'subscribe' && token === VERIFY_TOKEN) {
            console.log('✅ WEBHOOK_VERIFIED');
            res.status(200).send(challenge);
        } else {
            res.sendStatus(403);
        }
    }
});

// --- RECEPCIÓN DE MENSAJES ---
app.post('/webhook', (req, res) => {
    let body = req.body;

    if (body.object === 'page') {
        body.entry.forEach(entry => {
            if (entry.messaging && entry.messaging[0]) {
                let webhook_event = entry.messaging[0];
                let sender_psid = webhook_event.sender.id;

                if (webhook_event.message && webhook_event.message.text) {
                    manejarMensaje(sender_psid, webhook_event.message.text);
                }
            }
        });
        res.status(200).send('EVENT_RECEIVED');
    } else {
        res.sendStatus(404);
    }
});

// --- LÓGICA DEL BOT (MODO SILENCIOSO ACTIVADO) ---
function manejarMensaje(sender_psid, mensajeRecibido) {
    let textoUsuario = mensajeRecibido.toLowerCase();
    let respuestaBot = ""; 
    let encontrado = false;

    // 1. Saludo inicial (Solo si dicen hola y nada más, para iniciar la charla)
    if (textoUsuario === "hola" || textoUsuario === "buenas" || textoUsuario === "buenos dias" || textoUsuario === "buenas tardes") {
        respuestaBot = respuestas.mensajes_sistema.bienvenida;
        encontrado = true;
    }

    // 2. Buscar palabras clave de negocio o productos
    if (!encontrado) {
        respuestas.productos.forEach(categoria => {
            categoria.items.forEach(item => {
                if (item.keywords.some(key => textoUsuario.includes(key.toLowerCase()))) {
                    respuestaBot = item.respuesta;
                    encontrado = true;
                }
            });
        });
    }

    // 3. LA REGLA DE ORO: Si no entiende la frase, SE QUEDA CALLADO
    // Esto evita que interrumpa cuando Gabriel ya está chateando con el cliente.
    if (!encontrado) {
        console.log(`🤫 Silencio. El cliente dijo algo fuera del libreto: "${textoUsuario}". Turno de Gabriel.`);
        return; 
    }

    console.log(`📩 Mensaje de ${sender_psid}: ${textoUsuario}`);
    enviarMensaje(sender_psid, respuestaBot);
}

// --- FUNCIÓN PARA ENVIAR LA RESPUESTA ---
function enviarMensaje(sender_psid, respuesta) {
    const request_body = {
        "recipient": { "id": sender_psid },
        "message": { "text": respuesta }
    };

    axios.post(`https://graph.facebook.com/v19.0/me/messages?access_token=${PAGE_ACCESS_TOKEN}`, request_body)
        .then(() => console.log('📤 Mensaje enviado correctamente como Gabriel Diaz'))
        .catch(err => {
            console.error('❌ Error al enviar:', err.response ? err.response.data : err.message);
        });
}

// --- INICIO DEL SERVIDOR ---
const PORT = process.env.PORT || 10000; 
app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Servidor abierto y escuchando en puerto ${PORT}`);

});
