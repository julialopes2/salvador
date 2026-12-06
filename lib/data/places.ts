import pelourinho from "@/assets/pelourinho.jpg.asset.json";
import farol from "@/assets/farol-entardecer.jpg.asset.json";
import elevador from "@/assets/elevador-lacerda.jpg.asset.json";
import igreja from "@/assets/igreja-sao-francisco.jpg.asset.json";
import acaraje from "@/assets/baiana-acaraje.jpg.asset.json";
import casarao from "@/assets/casarao-restaurante.jpg.asset.json";
import guia from "@/assets/guia-turistico.jpg.asset.json";
import pousada from "@/assets/pousada.jpg.asset.json";
import portoBarra from "@/assets/porto-da-barra.jpg.asset.json";

/**
 * Conteúdo ILUSTRATIVO para a interface. Não representa credenciamento,
 * avaliações ou preços reais. Substituir pela base oficial (Supabase) na integração.
 */
export type Place = {
  id: string;
  name: string;
  category: "Ponto turístico" | "Gastronomia" | "Hospedagem" | "Guia de turismo" | "Ponto de apoio";
  neighborhood: string;
  description: string;
  image: string;
  priceRange?: string;
  hours?: string;
  tips: string[];
};

export const PLACES: Place[] = [
  { id: "farol-da-barra", name: "Farol da Barra", category: "Ponto turístico", neighborhood: "Barra", image: farol.url, hours: "Área externa aberta; museu com horário próprio", description: "Um dos cartões-postais de Salvador, famoso pelo pôr do sol na orla.", tips: ["Prefira o calçadão movimentado ao entardecer", "Guarde o celular entre as fotos", "Combine o transporte de volta antes do anoitecer"] },
  { id: "elevador-lacerda", name: "Elevador Lacerda", category: "Ponto turístico", neighborhood: "Comércio / Centro Histórico", image: elevador.url, description: "Liga a Cidade Alta à Cidade Baixa com vista para a Baía de Todos-os-Santos.", tips: ["Evite filas em horários de pico", "Atenção a abordagens no entorno da Cidade Baixa"] },
  { id: "igreja-sao-francisco", name: "Igreja e Convento de São Francisco", category: "Ponto turístico", neighborhood: "Pelourinho", image: igreja.url, description: "Templo barroco com interior revestido em talha dourada.", tips: ["Confira o horário de visitação antes de ir", "Combine preços de serviços antes de aceitá-los"] },
  { id: "pelourinho", name: "Largo do Pelourinho", category: "Ponto turístico", neighborhood: "Pelourinho", image: pelourinho.url, description: "Centro Histórico tombado, com casarios coloridos, museus e música.", tips: ["Combine previamente valores de fitinhas, fotos e pinturas", "Prefira ruas principais à noite"] },
  { id: "porto-da-barra", name: "Porto da Barra", category: "Ponto turístico", neighborhood: "Barra", image: portoBarra.url, description: "Praia de águas calmas, muito procurada no fim da tarde.", tips: ["Não deixe pertences sozinhos na areia", "Leve apenas o necessário"] },
  { id: "acaraje-exemplo", name: "Tabuleiro de acarajé (exemplo)", category: "Gastronomia", neighborhood: "Rio Vermelho", image: acaraje.url, priceRange: "Consulte no local", description: "Exemplo de cartão para baianas de acarajé. Dados reais serão carregados na integração.", tips: ["Pergunte o preço antes de pedir", "Prefira locais com preços visíveis"] },
  { id: "restaurante-exemplo", name: "Restaurante em casarão (exemplo)", category: "Gastronomia", neighborhood: "Pelourinho", image: casarao.url, priceRange: "Consulte no local", description: "Exemplo de cartão para restaurantes de culinária baiana.", tips: ["Peça o cardápio com preços", "Confira a taxa de serviço na conta"] },
  { id: "pousada-exemplo", name: "Pousada no Santo Antônio (exemplo)", category: "Hospedagem", neighborhood: "Santo Antônio Além do Carmo", image: pousada.url, priceRange: "Consulte no local", description: "Exemplo de cartão para hospedagens.", tips: ["Confirme a reserva diretamente com o estabelecimento", "Verifique políticas de cancelamento"] },
  { id: "guia-exemplo", name: "Guia de turismo (exemplo)", category: "Guia de turismo", neighborhood: "Centro Histórico", image: guia.url, priceRange: "Consulte com o guia", description: "Exemplo de cartão para guias. Confira o cadastro do guia no Cadastur antes de contratar.", tips: ["Peça para ver a credencial Cadastur", "Combine roteiro e valor por escrito"] },
];

export const CATEGORIES = ["Todos", "Ponto turístico", "Gastronomia", "Hospedagem", "Guia de turismo"] as const;

export const getPlace = (id: string) => PLACES.find((p) => p.id === id);
