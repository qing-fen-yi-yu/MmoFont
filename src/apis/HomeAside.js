import { publishRequest } from "@/utils/request";

export const getRoleMenu = (roleId)=>{
    return publishRequest('/menu/get/byRole','GET',roleId,)
}