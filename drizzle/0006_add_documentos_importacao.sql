CREATE TABLE `documentos_importacao` (
  `id` int AUTO_INCREMENT NOT NULL,
  `oportunidadeId` int NOT NULL,
  `tipoDocumentoImportacao` enum('RECAP','Q88','COO','COQ_ORIGEM','COA_ORIGEM','CP','DRAFT_BL','BL','COQ_DESTINO','COA_DESTINO') NOT NULL,
  `nomeOriginalDoc` varchar(255) NOT NULL,
  `fileKeyDoc` varchar(255) NOT NULL,
  `fileUrlDoc` varchar(500) NOT NULL,
  `mimeTypeDoc` varchar(100) NOT NULL,
  `tamanhoBytesDoc` int NOT NULL,
  `observacoesDoc` text,
  `uploadedById` int,
  `createdAtDoc` timestamp NOT NULL DEFAULT (now()),
  CONSTRAINT `documentos_importacao_id` PRIMARY KEY(`id`)
);
