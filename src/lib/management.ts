export const managementSections: {
  id: string;
  label: string;
  description: string;
  adminOnly?: boolean;
}[] = [
  {
    id: "surveys",
    label: "Formulários",
    description: "Publique pesquisas e gerencie os formulários de cada setor.",
  },
  {
    id: "questions",
    label: "Perguntas",
    description: "Organize as perguntas e suas tags para as avaliações.",
  },
  { id: "tags", label: "Tags", description: "Gerencie as classificações usadas nas avaliações." },
  {
    id: "ouvidoria",
    label: "Ouvidoria",
    description: "Acompanhe as manifestações e atualize suas pendências.",
  },
  {
    id: "settings",
    label: "Configurações gerais",
    description: "Defina as preferências de avisos para a administração.",
  },
  {
    id: "sectors",
    label: "Setores",
    description: "Cadastre os setores que participam das pesquisas.",
  },
  {
    id: "users",
    label: "Usuários",
    description: "Crie acessos e consulte as pessoas da equipe.",
    adminOnly: true,
  },
];
