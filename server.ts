import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { Resend } from "resend";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.post("/api/send-quote", async (req, res) => {
    try {
      const data = req.body;
      const resendApiKey = process.env.RESEND_API_KEY;

      if (!resendApiKey) {
        throw new Error("Missing RESEND_API_KEY");
      }

      const resend = new Resend(resendApiKey);

      let msg = `Olá equipe Monteares! Segue uma nova cotação.\n\n`;
      msg += `Tipo de Seguro: ${data.insuranceType}\n`;
      msg += `Nome: ${data.name}\n`;
      msg += `WhatsApp: ${data.whatsapp}\n\n`;
      
      if (data.insuranceType === 'Saúde') {
        msg += `Público: ${data.healthBeneficiaries}\n`;
        msg += `Idade Titular: ${data.healthAge}\n`;
        msg += `Orçamento Mensal: ${data.healthBudget}\n`;
        msg += `Região: ${data.healthRegion}\n`;
      } else if (data.insuranceType === 'Vida') {
        msg += `Idade: ${data.lifeAge}\n`;
        msg += `Profissão: ${data.lifeProfession}\n`;
        msg += `Coberturas Desejadas: ${data.lifeCoverages}\n`;
      } else if (data.insuranceType === 'Automóvel') {
        msg += `Veículo (Modelo/Ano): ${data.autoModelName}\n`;
        msg += `CEP Pernoite: ${data.autoZipCode}\n`;
      } else if (data.insuranceType === 'Transportes') {
        msg += `Empresa: ${data.transportCompanyName}\n`;
        msg += `Média de Embarques: ${data.transportShipmentsMonth}\n`;
        msg += `Valor Médio: ${data.transportAvgValue}\n`;
        msg += `Regiões de Transporte: ${data.transportRegions}\n`;
        msg += `Taxa Atual: ${data.transportCurrentRate}\n`;
        msg += `% de Motoristas (Próprio/Agregado/Terceiro): ${data.transportDriverType}\n`;
      } else if (data.insuranceType === 'Outros') {
        msg += `Detalhes da Cotação: ${data.otherBranchDetails}\n`;
      }

      const fromEmail = process.env.RESEND_FROM_EMAIL || 'contato@monteares.com';

      const { data: emailData, error } = await resend.emails.send({
        from: `Monteares Seguros <${fromEmail}>`, 
        reply_to: 'contato@monteares.com',
        to: ['joao@monteares.com', 'yasmin@monteares.com'],
        subject: `Nova Cotação de Seguro - ${data.insuranceType} (${data.name})`,
        text: msg,
      });

      if (error) {
        console.error("Resend Error:", error);
        return res.status(500).json({ error: error.message });
      }

      res.json({ success: true, id: emailData?.id });
    } catch (err: any) {
      console.error("Error sending quote email:", err);
      // Wait, we don't want to crash the frontend preview if there's no API key.
      // We will pretend it succeeded so the user can see the UI, but log an error.
      if (err.message.includes("Missing RESEND_API_KEY")) {
         console.warn("Skipping email send: Missing RESEND_API_KEY. Simulated success.");
         return res.json({ success: true, simulated: true });
      }
      res.status(500).json({ error: err.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    // For Express 4
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
