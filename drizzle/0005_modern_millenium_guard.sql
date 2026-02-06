CREATE TABLE `alertas_importacao` (
	`id` int AUTO_INCREMENT NOT NULL,
	`oportunidadeId` int NOT NULL,
	`tipoAlertaImportacao` enum('ETA_PROXIMO','NEGOCIACAO_PARADA','GAP_TANCAGEM','RECAP_PENDENTE') NOT NULL,
	`severidadeImportacao` enum('BAIXA','MEDIA','ALTA','CRITICA') NOT NULL,
	`tituloAlertaImportacao` varchar(200) NOT NULL,
	`descricaoAlertaImportacao` text NOT NULL,
	`lidoAlertaImportacao` int NOT NULL DEFAULT 0,
	`createdAtAlertaImportacao` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `alertas_importacao_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `capacidade_planejada_tancagem` (
	`id` int AUTO_INCREMENT NOT NULL,
	`portoId` int NOT NULL,
	`terminalId` int,
	`produto` varchar(100),
	`periodoInicio` date NOT NULL,
	`periodoFim` date NOT NULL,
	`capacidadeDisponivelM3` decimal(12,2) NOT NULL,
	`observacoes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `capacidade_planejada_tancagem_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `oportunidade_portos_alternativos` (
	`id` int AUTO_INCREMENT NOT NULL,
	`oportunidadeId` int NOT NULL,
	`portoId` int NOT NULL,
	CONSTRAINT `oportunidade_portos_alternativos_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `oportunidades_importacao` (
	`id` int AUTO_INCREMENT NOT NULL,
	`codigoOportunidade` varchar(20) NOT NULL,
	`nomeNavio` varchar(150) NOT NULL,
	`produto` varchar(100) NOT NULL,
	`densidadeTempRef` varchar(50),
	`fornecedorTrader` varchar(200),
	`incotermModalidade` varchar(100),
	`deadlineValidadeOferta` timestamp,
	`observacoesDeal` text,
	`volumeTotalNavioM3` decimal(12,2) NOT NULL,
	`volumeAlvoNegociadoM3` decimal(12,2) NOT NULL,
	`toleranciaVolumePercent` decimal(5,2),
	`volumeConfirmadoM3` decimal(12,2),
	`responsavelTancagem` enum('NOSSA','FORNECEDOR') NOT NULL,
	`portoDescargaPrincipalId` int,
	`portoTerminalFornecedor` varchar(200),
	`custoEstimadoTancagemAdicional` decimal(12,2),
	`custoEstimadoRiscoDemurrage` decimal(12,2),
	`statusOportunidade` enum('DRAFT','IN_PROGRESS','APPROVED','FIXED_CONFIRMED','CANCELLED','EXECUTED','CLOSED') NOT NULL DEFAULT 'DRAFT',
	`chkPrecoCondicaoOk` int NOT NULL DEFAULT 0,
	`chkCreditoRiscoFornecedorOk` int NOT NULL DEFAULT 0,
	`chkLogisticaSlotOk` int NOT NULL DEFAULT 0,
	`chkTancagemOk` int NOT NULL DEFAULT 0,
	`chkDocumentosOk` int NOT NULL DEFAULT 0,
	`ownerId` int,
	`aprovadorId` int,
	`dataCriacao` timestamp NOT NULL DEFAULT (now()),
	`dataAprovacao` timestamp,
	`dataFechamento` timestamp,
	`dataExecucao` timestamp,
	`recapFileUrl` varchar(500),
	`recapFileKey` varchar(255),
	`recapNomeOriginal` varchar(255),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `oportunidades_importacao_id` PRIMARY KEY(`id`),
	CONSTRAINT `oportunidades_importacao_codigoOportunidade_unique` UNIQUE(`codigoOportunidade`)
);
--> statement-breakpoint
CREATE TABLE `port_calls` (
	`id` int AUTO_INCREMENT NOT NULL,
	`oportunidadeId` int NOT NULL,
	`sequencia` int NOT NULL,
	`portoId` int NOT NULL,
	`paisUf` varchar(50),
	`etaPrevisto` timestamp,
	`etbPrevisto` timestamp,
	`etdPrevisto` timestamp,
	`tipoOperacao` enum('DESCARREGA','PASSA','POSSIVEL_DESCARREGA') NOT NULL,
	`volumePrevistoM3` decimal(12,2),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `port_calls_id` PRIMARY KEY(`id`)
);
