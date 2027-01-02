// Τα πεδία που γράφουν σήμερα τα δίκτυα, οι εκσκαφές και η θέρμανση στο IFC, ανά ομάδα. Μόνο ονόματα πεδίων, καμία τιμή.
// Νέο πεδίο στο IFC: μπαίνει κι εδώ, και το τεστ ζητά το ελληνικό του όνομα στο onomata_diktyon.js.
export const PEDIA_DIKTYON = Object.freeze({
  PGE_Ekskafi: `
    Emvadon_m2 Epiplisma Etiketa Katastasi Ogkos_katharos_m3 Ogkos_stereou_m3 Ogkos_stroseon_mesa_m3 Ogkos_sympagis_m3 Ogkos_xalaros_m3 Pano_epifaneia Paxos_megisto_m Paxos_meso_m Platos_m
    Pythmenas_apolyto_m Pythmenas_montelou_m Sympyknosi Vathos_apo_fysiko_megisto_m Vathos_elaxisto_m Vathos_megisto_m Vathos_meso_m`.trim().split(/\s+/),
  PGE_Strosi: `
    Emvadon_m2 Etiketa Kalyptei Katastasi Memvrani_m2 Ogkos_m3 Paxos_m Pigi Simeiosi Stathmi_kato_m Stathmi_pano_m Theseis`.trim().split(/\s+/),
  PGE_Diktyo: `
    AWs Akinito Ammopagida_m Ano_akro_m Anoigma_min_mm2 Anoigma_mm Antoxi_6x12_l_s Antoxi_l_s Anypsosi_membranis_m Apaiteitai_7_5_1 Apaiteitai_7_5_2 Apaiteitai_7_5_3 Apaiteitai_8_3_1
    Apaiteitai_8_3_2 Apaiteitai_8_3_3 Apaiteitai_8_3_4 Apaiteitai_8_3_5 Apaiteitai_8_3_6 Apaiteitai_kleidoma Apostasi_apo_osmopagida_m Apostasi_m Apothiki Axonas_apolytos_m Axonas_m DN
    D_esoteriki_mm D_exoteriki_mm Diamerisma Diastasi Diataxi Diatomi Dielefsi Dromos Efedriko_reuma Egkrisi Eidos Emvadon_m2 Emvadon_pou_pianei_m2 Erotisi Esoteriko_m Feron_toixio
    Feron_toixio_GlobalId Fortio Fyllo Gonia_moires Grammi Isxys_W Isxys_apolleion_W Kanonas Katastasi Kato_akro_m Klisi Klisi_keimeno Klisi_yp_oro Klisi_yp_oro_ok Koryfi_thilias_m Ktirio
    Kykloma Manometriko_m Metakinisi Metavasi Mikos_m Orio_plirosis Orofos Pano_apo_stegi_m Paradoxi Paroxi_antlias_l_s Paroxi_l_h Paroxi_l_min Paroxi_l_s Perithorio_os_sxara_m Pigi Pigi_antoxis
    Pigi_apaitiseon Platos_cm Platos_m Plirosi_Qs_syn_Qp Plirosi_h_d Plirosi_paroxis Plithos Pou Prosoxi Protypo Ptosi_mm Ptosi_piesis_kPa Pyrofragi Pythmenas_ananti_m Pythmenas_apolyto_m
    Pythmenas_eisodou_m Pythmenas_exodou_apolytos_m Pythmenas_exodou_m Pythmenas_katanti_m Qp_l_s Qs_l_s Rotima SAWs Simeiosi Skalopatia Stathmi_ano_m Stathmi_apolixis_m
    Stathmi_kalymmatos_apolyti_m Stathmi_kalymmatos_m Stathmi_kato_m Stathmi_nerou_m Stathmi_pythmena_m Stathmi_rois_m Stathmi_skepis_m Stathmi_yperypsosis_m Statikos Stili Taxytita_m_s
    Thermokrasia_dapedou_C Thermokrasia_epistrofis_C Thermokrasia_prosagogis_C Thesi Trypa_mm Vathos_cm Vathos_megisto_m Vathos_meso_m Vathos_pato_m Vathos_pythmena_paradoxi_m Vathos_roi_m
    Vathos_rois_m Vima_cm Vroxi Vroxi_aixmis_l_s Xoros Ydrorroi Yperypsosi_cm Ypo_piesi Ypodoxeas Ypsos_apomonosis_mm Ypsos_kato_apo_solina_m Ypsos_m Ypsos_podion_m`.trim().split(/\s+/),
  PGE_Hlektrologika: `
    Aktina_m Ale_retour Asfaleia_A Asfaleia_lm Diaforiko_mA Diaforikos Diamerisma Diametros Dromoi Enoseis Epifaneia Faseis Fotismos_asfaleias I_A Isxys_W Isxys_kVA Isxys_perivallontos_xorou_W
    Isxys_sxediasmou_W Kalodio Katastasi Kodikos Koino_xantaki Kormos Ktirio Kykloma Kyklomata MCB Mikos_m Mikos_max_m Mikos_prometrisis_m Mikos_xaraxis_m Omada Orio_90m_ok Orofos
    Oudeteros_sto_kouti Pachos_toixou_m Paratirisi Paroxi Perigrafi Perioxi Pigi Pigi_stathmis Pinakas Platos_m Prosoxi Prostasia Ptosi_tasis_pct Pyli RCD Revma_A Roi_lm Seires_DIN Shmeia
    Stathmi_kalymmatos_apolyti_m Stathmi_stoxos_lx Syndesi Topothetisi Vathos_m W Xoros Xroma_K Ypsos_apo_edafos_m Ypsos_kentrou_m Ypsos_m`.trim().split(/\s+/),
});
