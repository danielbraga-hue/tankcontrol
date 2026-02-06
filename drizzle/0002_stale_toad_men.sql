CREATE TABLE `arquivos_contrato` (
	`id` int AUTO_INCREMENT NOT NULL,
	`contratoId` int NOT NULL,
	`nomeOriginal` varchar(255) NOT NULL,
	`fileKey` varchar(255) NOT NULL,
	`fileUrl` varchar(500) NOT NULL,
	`mimeType` varchar(100) NOT NULL,
	`tamanhoBytes` int NOT NULL,
	`tipoDocumento` enum('CONTRATO','PROPOSTA','ADITIVO','OUTRO') NOT NULL DEFAULT 'CONTRATO',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `arquivos_contrato_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `contrato_produtos` (
	`id` int AUTO_INCREMENT NOT NULL,
	`contratoId` int NOT NULL,
	`produto` varchar(50) NOT NULL,
	`capacidadeContratadaM3` decimal(12,2),
	`volumeMinimoGarantidoM3Mes` decimal(12,2),
	`custoFixoMensal` decimal(12,2),
	`custoVariavelPorM3` decimal(10,2),
	`capacidadeMaxOperacionalM3` decimal(12,2),
	`valorCobrancaPorM3` decimal(10,2),
	`limiteMensalM3` decimal(12,2),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `contrato_produtos_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `contratos` MODIFY COLUMN `produto` varchar(50);--> statement-breakpoint
ALTER TABLE `alertas` ADD `contratoProdutoId` int;--> statement-breakpoint
ALTER TABLE `contratos` ADD `arquivoUrl` varchar(500);--> statement-breakpoint
ALTER TABLE `contratos` ADD `arquivoNome` varchar(255);--> statement-breakpoint
ALTER TABLE `contratos` ADD `arquivoKey` varchar(255);--> statement-breakpoint
ALTER TABLE `uso_tancagem` ADD `contratoProdutoId` int;--> statement-breakpoint
ALTER TABLE `uso_tancagem` ADD `produto` varchar(50);