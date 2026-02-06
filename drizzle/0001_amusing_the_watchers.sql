CREATE TABLE `alertas` (
	`id` int AUTO_INCREMENT NOT NULL,
	`contratoId` int NOT NULL,
	`tipoAlerta` enum('SUBUTILIZACAO','RISCO_GARGALO','VENCIMENTO_PROXIMO','CUSTO_ELEVADO') NOT NULL,
	`severidade` enum('BAIXA','MEDIA','ALTA','CRITICA') NOT NULL,
	`titulo` varchar(200) NOT NULL,
	`descricao` text NOT NULL,
	`valorImpacto` decimal(12,2),
	`lido` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `alertas_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `contratos` (
	`id` int AUTO_INCREMENT NOT NULL,
	`terminalId` int NOT NULL,
	`dataInicio` date NOT NULL,
	`dataFim` date NOT NULL,
	`status` enum('ATIVO','ENCERRADO','EM_RENOVACAO') NOT NULL DEFAULT 'ATIVO',
	`modeloComercial` enum('MOVIMENTACAO','TAKE_OR_PAY') NOT NULL,
	`produto` varchar(50) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `contratos_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `contratos_movimentacao_detalhes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`contratoId` int NOT NULL,
	`tipoCobranca` enum('R$/m3_movimentado','R$/giro') NOT NULL,
	`valorCobranca` decimal(10,2) NOT NULL,
	`capacidadeMaxOperacionalM3` decimal(12,2) NOT NULL,
	`limiteMensalM3` decimal(12,2),
	`multaExcessoValor` decimal(10,2),
	CONSTRAINT `contratos_movimentacao_detalhes_id` PRIMARY KEY(`id`),
	CONSTRAINT `contratos_movimentacao_detalhes_contratoId_unique` UNIQUE(`contratoId`)
);
--> statement-breakpoint
CREATE TABLE `contratos_take_or_pay_detalhes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`contratoId` int NOT NULL,
	`capacidadeContratadaM3` decimal(12,2) NOT NULL,
	`volumeMinimoGarantidoM3Mes` decimal(12,2) NOT NULL,
	`custoFixoMensal` decimal(12,2) NOT NULL,
	`custoVariavelPorM3` decimal(10,2),
	`regraCompensacao` varchar(200),
	CONSTRAINT `contratos_take_or_pay_detalhes_id` PRIMARY KEY(`id`),
	CONSTRAINT `contratos_take_or_pay_detalhes_contratoId_unique` UNIQUE(`contratoId`)
);
--> statement-breakpoint
CREATE TABLE `cotacoes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`terminalId` int NOT NULL,
	`dataCotacao` date NOT NULL,
	`modeloComercialOfertado` enum('MOVIMENTACAO','TAKE_OR_PAY') NOT NULL,
	`capacidadeOfertadaM3` decimal(12,2) NOT NULL,
	`valorUnitario` decimal(10,2) NOT NULL,
	`volumeMinimoM3` decimal(12,2),
	`prazoContratualMeses` int NOT NULL,
	`produto` varchar(50) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `cotacoes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `portos` (
	`id` int AUTO_INCREMENT NOT NULL,
	`nome` varchar(100) NOT NULL,
	`uf` varchar(2) NOT NULL,
	`latitude` decimal(10,7) NOT NULL,
	`longitude` decimal(10,7) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `portos_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `terminais` (
	`id` int AUTO_INCREMENT NOT NULL,
	`portoId` int NOT NULL,
	`nomeOperador` varchar(100) NOT NULL,
	`nomeTerminal` varchar(150) NOT NULL,
	`capacidadeTotalM3` decimal(12,2),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `terminais_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `uso_tancagem` (
	`id` int AUTO_INCREMENT NOT NULL,
	`contratoId` int NOT NULL,
	`dataRegistro` date NOT NULL,
	`volumeMovimentadoM3` decimal(12,2) NOT NULL,
	`navio` varchar(100),
	`operacao` enum('ENTRADA','SAIDA') NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `uso_tancagem_id` PRIMARY KEY(`id`)
);
