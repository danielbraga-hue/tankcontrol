import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import MapaOperacoes from "./pages/MapaOperacoes";
import AnaliseCapacidade from "./pages/AnaliseCapacidade";
import AnaliseCustos from "./pages/AnaliseCustos";
import Alertas from "./pages/Alertas";
import CadastroContrato from "./pages/CadastroContrato";
import RegistroSaldo from "./pages/RegistroSaldo";
import AnaliseEficiencia from "./pages/AnaliseEficiencia";
import CadastroCotacao from "./pages/CadastroCotacao";
import Contratos from "./pages/Contratos";
import CadastroTerminal from "./pages/CadastroTerminal";
import PipelineImportacoes from "./pages/PipelineImportacoes";
import NovaImportacao from "./pages/NovaImportacao";
import DetalheImportacao from "./pages/DetalheImportacao";
import CapacidadePlanejada from "./pages/CapacidadePlanejada";

function Router() {
  return (
    <Switch>
      <Route path={"/"} component={Home} />
      <Route path={"/mapa"} component={MapaOperacoes} />
      <Route path={"/capacidade"} component={AnaliseCapacidade} />
      <Route path={"/eficiencia"} component={AnaliseEficiencia} />
      <Route path={"/custos"} component={AnaliseCustos} />
      <Route path={"/alertas"} component={Alertas} />
      <Route path={"/contratos/novo"} component={CadastroContrato} />
      <Route path={"/saldo"} component={RegistroSaldo} />
      <Route path={"/cotacoes/novo"} component={CadastroCotacao} />
      <Route path={"/contratos"} component={Contratos} />
      <Route path={"/terminais/novo"} component={CadastroTerminal} />
      <Route path={"/importacoes"} component={PipelineImportacoes} />
      <Route path={"/importacoes/nova"} component={NovaImportacao} />
      <Route path={"/importacoes/capacidade-planejada"} component={CapacidadePlanejada} />
      <Route path={"/importacoes/:id"} component={DetalheImportacao} />
      <Route path={"/404"} component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
