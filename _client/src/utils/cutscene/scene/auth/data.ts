export type Vec3 = readonly [x: number, y: number, z: number];
export type Pose = readonly [number, number, number, number, number, number];

export const AUTH_SCENE_CENTER: Vec3 = [-325.121, 640.246, 172.401];
export const AUTH_SCENE_TIME = 21;
export const AUTH_FADE_IN_MS = 4000;
export const AUTH_FADE_OUT_MS = 0;
export const SHOT_MS = 30000;

export const AUTH_CAMERA_SHOTS: [from: Pose, to: Pose][] = [
    [[-312.2065, 600.6359, 176.0669, -14.7316, 0, 87.4305], [-338.8491, 600.8691, 172.5677, -3.7473, 0, 90.3820]],
    [[-377.2542, 586.3222, 183.0598, -10.5260, 4.3419, -67.8844], [-334.1567, 599.7125, 171.6569, -4.3055, 0, -96.1101]],
    [[-317.6255, 593.3036, 172.1674, -2.6820, 0, -156.5273], [-342.3650, 598.3140, 172.4581, 1.7668, -5.3386, 105.3167]],
    [[-315.4909, 563.5811, 183.8640, -9.8079, 0, 16.8539], [-330.2535, 603.5623, 175.0152, -21.5401, 1.1473, -85.8614]],
    [[-294.9429, 572.9749, 193.7722, -5.9101, 2.1458, 137.9181], [-327.7307, 595.8958, 171.7792, -0.1621, 0, -31.2546]],
    [[-343.5170, 554.3149, 180.2774, -11.4219, 1.0887, 7.6716], [-336.8266, 593.2615, 172.9311, -9.0596, 0, -13.3013]],
    [[-321.4196, 599.1630, 173.4498, -17.3272, 0, -42.0387], [-343.7611, 574.0532, 184.2516, 1.6885, -5.3384, 134.8897]],
];

export type AuthPed = {
    model: string;
    position: Vec3;
    heading: number;
    animation?: readonly [dict: string, name: string];
    scenario?: string;
};

export const AUTH_PEDS: AuthPed[] = [
    { model: "u_m_y_staggrm_01", position: [-324.0053, 604.0095, 172.4014], heading: 172.80, animation: ["timetable@denice@ig_1", "idle_b"] },
    { model: "a_m_y_jetski_01", position: [-332.623, 595.926, 171.754], heading: 55.86, animation: ["timetable@amanda@drunk@idle_a", "idle_pinot"] },
    { model: "a_f_y_topless_01", position: [-324.939, 605.553, 172.401], heading: -142.44, animation: ["timetable@amanda@ig_3", "ig_3_base_tracy"] },
    { model: "ig_stretch", position: [-318.165, 602.385, 172.448], heading: 132.90, animation: ["switch@trevor@trev_smoking_meth", "trev_smoking_meth_loop"] },
    { model: "a_m_y_beach_03", position: [-337.610, 596.839, 171.955], heading: 161.86, animation: ["amb@world_human_bum_standing@drunk@base", "base"] },
    { model: "a_m_y_beach_01", position: [-333.539, 598.308, 172.00], heading: 148.99, animation: ["rcmtmom_1leadinout", "tmom_1_rcm_p3_leadout_loop"] },
    { model: "g_m_y_mexgoon_03", position: [-320.533, 602.557, 172.454], heading: -79.26, animation: ["timetable@lamar@ig_3", "003131_01_gc_las_ig_3_p3_traffic_jam_stretch"] },
    { model: "a_m_o_tramp_01", position: [-343.145, 603.305, 171.957], heading: 153.98, animation: ["amb@world_human_bum_slumped@male@laying_on_right_side@idle_b", "idle_d"] },
    { model: "s_m_y_cop_01", position: [-343.355, 600.416, 171.957], heading: -112.88, animation: ["amb@world_human_cop_idles@female@base", "base"] },
    { model: "s_f_y_cop_01", position: [-344.454, 601.442, 171.957], heading: -112.97, animation: ["amb@world_human_cop_idles@female@idle_a", "idle_a"] },
    { model: "a_f_y_beach_02", position: [-341.6478, 599.8355, 171.9561], heading: 66.25, animation: ["amb@world_human_hang_out_street@female_arms_crossed@base", "base"] },
    { model: "a_c_cat_01", position: [-333.461, 599.598, 171.670], heading: -45.53, scenario: "WORLD_CAT_SLEEPING_GROUND" },
    { model: "a_f_y_juggalo_01", position: [-326.184, 598.265, 171.051], heading: -103.63, animation: ["anim@amb@nightclub@dancers@crowddance_facedj@low_intesnsity", "li_dance_facedj_09_v1_male^6"] },
    { model: "a_m_y_musclbeac_02", position: [-324.819, 597.355, 171.051], heading: 25.45, animation: ["anim@amb@nightclub@dancers@crowddance_facedj@hi_intensity", "hi_dance_facedj_17_v1_female^5"] },
    { model: "ig_tracydisanto", position: [-324.694, 599.436, 171.051], heading: 118.21, animation: ["anim@amb@nightclub@dancers@crowddance_facedj@hi_intensity", "hi_dance_facedj_09_v2_female^3"] },
    { model: "ig_g", position: [-319.420, 595.443, 172.854], heading: -45.03, animation: ["rcm_epsilonism4", "esp_4_ig_1_jimmy_lookaround_base_jb"] },
    { model: "ig_ramp_gang", position: [-315.702, 596.465, 172.854], heading: 63.68, animation: ["rcm_barry3", "barry_3_sit_loop"] },
];

export type AuthProp = { model: string; position: Vec3; rotation: Vec3 };

export const AUTH_PROPS: AuthProp[] = [
    { model: "prop_boombox_01", position: [-322.6935, 601.7344, 171.6930], rotation: [0, 0, -54.5985] },
    { model: "prop_wall_light_01a", position: [-326.7241, 603.4323, 170.6412], rotation: [-4.2688, 1.7999, -21.1998] },
    { model: "prop_wall_light_01a", position: [-324.8136, 595.2762, 170.8262], rotation: [-2.6680, -1, 161.9909] },
    { model: "prop_spot_01", position: [-325.3034, 610.4017, 175.6964], rotation: [40.4001, 4, -46.5971] },
    { model: "prop_ld_farm_table02", position: [-328.8811, 606.9308, 171.5895], rotation: [0, 0, 96.2944] },
    { model: "prop_wall_light_14b", position: [-312.7681, 601.8895, 174.0426], rotation: [0, 0, -29.8997] },
    { model: "prop_wall_light_05c", position: [-338.8908, 602.9319, 174.6557], rotation: [0, 0, -25.5997] },
];