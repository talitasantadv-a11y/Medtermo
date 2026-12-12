import { Router } from "express";
import { autenticar } from "../middleware/auth";
import {
  atualizarSessao,
  criarSessao,
  enviarEvidencia,
  listarAgenda,
  listarSessoes,
  obterSessao,
  obterTermoMontado,
  removerEvidencia,
} from "../controllers/sessaoController";
import { gerarDocxSessao, gerarPdfSessao } from "../controllers/pdfController";
import { uploadEvidencia } from "../middleware/upload";

const router = Router();
router.use(autenticar);

router.get("/", listarSessoes);
router.post("/", criarSessao);
router.get("/agenda", listarAgenda);
router.get("/:id", obterSessao);
router.put("/:id", atualizarSessao);
router.get("/:id/termo", obterTermoMontado);
router.get("/:id/pdf", gerarPdfSessao);
router.get("/:id/docx", gerarDocxSessao);
router.post("/:id/evidencia", uploadEvidencia.single("arquivo"), enviarEvidencia);
router.delete("/:id/evidencia", removerEvidencia);

export default router;
