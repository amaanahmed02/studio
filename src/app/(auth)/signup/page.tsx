
'use client';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/AuthContext';
import React, { useState, FormEvent } from 'react';
import { Loader2, UserPlus, Eye, EyeOff, Check, ChevronsUpDown } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import Image from "next/image";
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import type { UserRole } from '@/types';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';


const institutions = [
    { code: "AP02", name: "Dept. of Architecture, Andhra University" },
    { code: "AP08", name: "ANU College of Architecture & Planning, Acharya Nagarjuna University" },
    { code: "AP11", name: "School of Architecture, GITAM" },
    { code: "AP18", name: "School of Planning and Architecture, Vijayawada" },
    { code: "AP19", name: "M.R.K. College of Architecture" },
    { code: "AP21", name: "Dept. of Architecture, K.L.E.F. University" },
    { code: "AP23", name: "Chadalawada Aruna School of Architecture" },
    { code: "AP24", name: "School of Architecture, Dr. YSR Architecture and Fine Arts University" },
    { code: "AS01", name: "Guwahati College of Architecture" },
    { code: "AS02", name: "Royal School of Architecture" },
    { code: "AS03", name: "HAM-AK College of Architecture, Planning and Design" },
    { code: "BR01", name: "Dept. of Architecture, National Institute of Technology, Patna" },
    { code: "BR05", name: "School of Architecture, Gaya College of Engineering" },
    { code: "CG01", name: "Dept. of Architecture, National Institute of Technology, Raipur" },
    { code: "CG08", name: "Amity School of Architecture and Planning" },
    { code: "CH01", name: "Chandigarh College of Architecture" },
    { code: "DL01", name: "School of Planning and Architecture, Delhi" },
    { code: "DL03", name: "College of Architecture Vastu Kala Academy" },
    { code: "DL04", name: "Faculty of Architecture and Ekistics, Jamia Millia Islamia" },
    { code: "DL06", name: "University School of Architecture & Planning, GGSIPU" },
    { code: "DL07", name: "MBS School of Planning and Architecture" },
    { code: "DL09", name: "Dept. of Architecture, Indira Gandhi Delhi Technical University for Women" },
    { code: "DL10", name: "Dept. of Architecture and Planning, Netaji Subhas University of Tech." },
    { code: "GA01", name: "Goa College of Architecture, Panaji" },
    { code: "GJ01", name: "Faculty of Architecture, M.S. University of Baroda" },
    { code: "GJ02", name: "Faculty of Architecture, CEPT University" },
    { code: "GJ03", name: "D.C. Patel School of Architecture, APIED" },
    { code: "GJ04", name: "Faculty of Architecture, Sarvajanik College of Engineering & Tech." },
    { code: "GJ05", name: "College of Architecture, SVIT Vasad" },
    { code: "GJ06", name: "Indubhai Parekh School of Architecture" },
    { code: "GJ08", name: "Institute of Architecture, HNGU" },
    { code: "GJ09", name: "G.C. Patel Institute of Architecture (VNSGU)" },
    { code: "GJ11", name: "School of Architecture, Anant National University" },
    { code: "GJ12", name: "School of Design and Architecture, Navrachana University" },
    { code: "GJ13", name: "Faculty of Architecture, Parul University" },
    { code: "GJ16", name: "Institute of Design, Environment and Architecture, Indus University" },
    { code: "GJ17", name: "Bhagwan Mahavir College of Architecture" },
    { code: "GJ18", name: "L.J. School of Architecture" },
    { code: "GJ19", name: "Raman Bhakta School of Architecture" },
    { code: "GJ20", name: "Institute of Architecture & Planning, Nirma University" },
    { code: "GJ23", name: "Swarrnim Institute of Design" },
    { code: "GJ24", name: "Sal School of Architecture" },
    { code: "GJ25", name: "Institute of Architecture, Ganpat University" },
    { code: "GJ34", name: "P.P. Savani School of Architecture" },
    { code: "GJ36", name: "Manjushree Institute of Design" },
    { code: "HP01", name: "Dept. of Architecture, National Institute of Technology, Hamirpur" },
    { code: "HP06", name: "Rajiv Gandhi Govt. Engineering College Kangra" },
    { code: "HR01", name: "Sushant School of Art and Architecture" },
    { code: "HR02", name: "Deen Bandhu Chhotu Ram University of Science & Tech." },
    { code: "HR03", name: "Gateway College of Architecture & Design" },
    { code: "HR08", name: "Lingayas University School of Architecture" },
    { code: "HR11", name: "Ganga Institute of Architecture & Town Planning" },
    { code: "HR13", name: "Amity School of Architecture & Planning, Gurgaon" },
    { code: "HR14", name: "Hindu College of Design, Architecture & Planning" },
    { code: "HR15", name: "Dept. of Planning and Architecture, DLC SUPVA" },
    { code: "HR21", name: "School of Architecture & Planning, K.R. Mangalam University" },
    { code: "HR26", name: "Delhi Institute of Architecture & Planning" },
    { code: "HR30", name: "World School of Planning and Architecture" },
    { code: "HR31", name: "Jindal School of Design and Architecture" },
    { code: "HR32", name: "St. Andrews College of Architecture & Planning" },
    { code: "HR33", name: "CCLS College of Architecture & Design" },
    { code: "HR34", name: "Dept. of Architecture, National Institute of Technology, Kurukshetra" },
    { code: "JH01", name: "Dept. of Architecture & Planning, BIT Mesra" },
    { code: "JK01", name: "School of Architecture and Landscaping, SMVD University" },
    { code: "JK03", name: "School of Architecture, GCET Jammu" },
    { code: "JK04", name: "School of Architecture-Kashmir" },
    { code: "JK05", name: "Dept. of Architecture, Islamic University of Science & Tech." },
    { code: "KA01", name: "School of Architecture, UVCE" },
    { code: "KA02", name: "Manipal School of Architecture and Planning" },
    { code: "KA02A", name: "School of Design and Architecture, Manipal University (Dubai)" },
    { code: "KA03", name: "BMS College of Architecture" },
    { code: "KA05", name: "School of Architecture, KLE Technological University" },
    { code: "KA06", name: "Poojya Dr. Shivakumar Swamiji School of Architecture" },
    { code: "KA07", name: "Dayananda Sagar College of Architecture" },
    { code: "KA08", name: "School of Architecture, BLDEA’s College of Eng. & Tech." },
    { code: "KA09", name: "Malik Sandal Institute of Art & Architecture" },
    { code: "KA11", name: "School of Architecture, M.S. Ramaiah Institute of Tech." },
    { code: "KA12", name: "R.V. College of Architecture" },
    { code: "KA13", name: "School of Architecture, Siddaganga Institute of Tech." },
    { code: "KA14", name: "School of Architecture, Gogte Institute of Tech." },
    { code: "KA15", name: "School of Planning and Architecture, University of Mysore" },
    { code: "KA16", name: "Acharya's NRV School of Architecture" },
    { code: "KA17", name: "BMS School of Architecture" },
    { code: "KA19", name: "The Oxford School of Architecture" },
    { code: "KA21", name: "School of Architecture, Srinivas Institute of Tech." },
    { code: "KA22", name: "School of Architecture, DSATM" },
    { code: "KA24", name: "SJB School of Architecture and Planning" },
    { code: "KA25", name: "IMPACT School of Architecture" },
    { code: "KA27", name: "Gopalan School of Architecture and Planning" },
    { code: "KA29", name: "Mysore School of Architecture" },
    { code: "KA31", name: "Bearys Enviro-Architecture Design School" },
    { code: "KA32", name: "Nitte Institute of Architecture" },
    { code: "KA33", name: "K.S. School of Architecture" },
    { code: "KA34", name: "Wadiyar Centre For Architecture" },
    { code: "KA35", name: "Aditya Academy of Architecture and Design" },
    { code: "KA36", name: "School of Architecture, Reva University" },
    { code: "KA37", name: "School of Architecture, CMR University" },
    { code: "KA38", name: "Sri Siddhartha School of Architecture" },
    { code: "KA39", name: "Faculty of Architecture, PES University" },
    { code: "KA41", name: "Nitte School of Architecture Planning and Design" },
    { code: "KA42", name: "Angadi School of Architecture" },
    { code: "KA43", name: "RNS School of Architecture" },
    { code: "KA44", name: "Sir MV School of Architecture" },
    { code: "KA45", name: "School of Architecture, Christ University" },
    { code: "KA46", name: "East West School of Architecture" },
    { code: "KA47", name: "Dept. of Architecture, Sharnbasva University" },
    { code: "KA48", name: "GSSS School of Architecture for Women" },
    { code: "KL01", name: "Dept. of Architecture, College of Eng. Thiruvananthapuram" },
    { code: "KL02", name: "School of Architecture, TKM College of Eng." },
    { code: "KL03", name: "School of Architecture, MES College of Eng." },
    { code: "KL04", name: "Dept. of Architecture, NIT Kozhikode" },
    { code: "KL05", name: "School of Architecture, Govt. Eng. College Thrissur" },
    { code: "KL07", name: "Devaki Ammas Guruvayurappan College of Architecture" },
    { code: "KL08", name: "Bishop Jerome School of Architecture & Design" },
    { code: "KL09", name: "School of Architecture, Rajiv-Gandhi Institute of Tech." },
    { code: "KL10", name: "Holy Crescent College of Architecture" },
    { code: "KL11", name: "TKM School of Architecture, Kollam" },
    { code: "KL12", name: "College of Architecture, Thiruvananthapuram" },
    { code: "KL14", name: "IES-College-of Architecture" },
    { code: "KL15", name: "ABATE Institute of Architecture" },
    { code: "KL17", name: "School of Architecture, College of Eng. and Tech. Payyanur" },
    { code: "KL18", name: "Asian School of Architecture and Design Innovations" },
    { code: "KL19", name: "Global Institute of Architecture" },
    { code: "KL20", name: "KMCT College of Architecture, Kozhikode" },
    { code: "KL21", name: "KMCT College of Architecture, Kallanthode" },
    { code: "KL22", name: "KMEA College of Architecture" },
    { code: "KL23", name: "School of Architecture, Mookambika Technical Campus" },
    { code: "KL24", name: "MES College of Architecture" },
    { code: "KL26", name: "Marian College of Architecture & Planning" },
    { code: "KL27", name: "Mangalam School of Architecture and Planning" },
    { code: "KL29", name: "Eranad Knowledge City College of Architecture" },
    { code: "KL30", name: "SCMS School of Architecture" },
    { code: "KL31", name: "Vedavyasa College of Architecture" },
    { code: "KL32", name: "Thejus College of Architecture" },
    { code: "KL34", name: "DC School of Architecture and Design, Vagamon" },
    { code: "KL35", name: "Avani Institute of Design" },
    { code: "KL37", name: "Nehru College of Architecture" },
    { code: "KL39", name: "SEED-A.P.J. Abdul Kalam School of Environmental Design" },
    { code: "KL41", name: "DC School of Architecture and Design, Trivandrum" },
    { code: "MH01", name: "Sir J.J. College of Architecture" },
    { code: "MH02", name: "L.S. Raheja School of Architecture" },
    { code: "MH03", name: "Academy of Architecture" },
    { code: "MH04", name: "Dept. of Architecture, VNIT Nagpur" },
    { code: "MH05", name: "BKPS College of Architecture" },
    { code: "MH06", name: "School of Architecture, College of Eng. & Tech., Akola" },
    { code: "MH07", name: "School of Architecture, D.Y. Patil College of Eng. & Tech." },
    { code: "MH08", name: "Dept. of Architecture, Maharashtra Institute of Tech." },
    { code: "MH09", name: "Prince Shivaji Maratha Boarding House's College of Arch." },
    { code: "MH10", name: "Marathwada Mitra Mandal's College of Architecture" },
    { code: "MH12", name: "Dept. of Architecture, Jawahar Lal Nehru Eng. College" },
    { code: "MH13", name: "MVP Samaj's College of Architecture" },
    { code: "MH14", name: "Bharati Vidyapeeth's College of Architecture, Navi Mumbai" },
    { code: "MH15", name: "Kamala Raheja Vidyanidhi Institute" },
    { code: "MH16", name: "D.Y. Patil School of Architecture" },
    { code: "MH17", name: "MES Pillai College of Architecture" },
    { code: "MH18", name: "Rizvi College of Architecture" },
    { code: "MH19", name: "Bharati Vidyapeeth University College of Architecture" },
    { code: "MH20", name: "Smt. Manoramabai Mundle College of Architecture" },
    { code: "MH21", name: "BNCA for Women, Pune" },
    { code: "MH23", name: "Shri Siddeshwar Shikshan Mandal’s College of Architecture" },
    { code: "MH24", name: "Appasaheb Birnale College of Architecture" },
    { code: "MH25", name: "School of Architecture, KITS Ramtek" },
    { code: "MH26", name: "Priyadarshini Institute of Architecture and Design Studies" },
    { code: "MH27", name: "IES College of Architecture" },
    { code: "MH28", name: "Dr. Baliram Hiray College of Architecture" },
    { code: "MH29", name: "Pravara Rural College of Architecture" },
    { code: "MH30", name: "Padmabhushan Dr. Vasantdada Patil College of Arch." },
    { code: "MH31", name: "M.C.E. Society's Allana College of Architecture" },
    { code: "MH32", name: "Padmashree Dr. D.Y. Patil College of Architecture" },
    { code: "MH33", name: "Sinhgad College of Architecture" },
    { code: "MH42", name: "Balwant Sheth School of Architecture" },
    { code: "MH47", name: "IDEAS-Institute of Design Education & Arch. Studies" },
    { code: "MH49", name: "Vidya Pratishthan's School of Architecture" },
    { code: "MH50", name: "ADA's Minerva College of Architecture" },
    { code: "MH51", name: "P.R. Patil College of Architecture" },
    { code: "MH53", name: "VIVA School of Architecture" },
    { code: "MH54", name: "Pillai’s HOC College of Architecture" },
    { code: "MH55", name: "School of Arch., AIKTC New Panvel" },
    { code: "MH56", name: "Dr. D.Y. Patil School of Architecture, Pune" },
    { code: "MH57", name: "Lokmanya Tilak Institute of Architecture & Design" },
    { code: "MH58", name: "Tulsiramji Gaikwad-Patil College of Architecture" },
    { code: "MH61", name: "St. Wilfred's Institute of Architecture" },
    { code: "MH62", name: "Aayojan School of Architecture and Design, Pune" },
    { code: "MH66", name: "SMEF’s BRICK School of Architecture" },
    { code: "MH67", name: "Aditya College of Art, Architecture & Design" },
    { code: "MH70", name: "Smt. Premalati Chavan College of Architecture" },
    { code: "MH71", name: "Anantrao Pawar College of Architecture" },
    { code: "MH73", name: "Thakur School of Architecture & Planning" },
    { code: "MH74", name: "S.B. Patil College of Architecture and Design" },
    { code: "MH75", name: "D.Y. Patil School of Architecture, Ambi" },
    { code: "MH76", name: "School of Environment and Architecture" },
    { code: "MH77", name: "C.T.E.S. College of Architecture" },
    { code: "MH79", name: "KJ's Trinity College of Architecture" },
    { code: "MH84", name: "Yashoda College of Architecture, Satara" },
    { code: "MH85", name: "Amity School of Architecture and Planning, Panvel" },
    { code: "MH86", name: "Smt. Kashibai Navale College of Architecture" },
    { code: "MH88", name: "MET’s School of Architecture and Interior Design" },
    { code: "MH89", name: "Vishwaniketan College of Architecture" },
    { code: "MH91", name: "Shri Shivaji Maratha Society's College of Architecture" },
    { code: "MH93", name: "Shri S.D. Patil College of Architecture" },
    { code: "MH94", name: "Smt. K.L. Tiwari College of Architecture" },
    { code: "MH95", name: "MIT ADT University’s School of Architecture" },
    { code: "MH96", name: "Pune District Education Association’s College of Arch." },
    { code: "MH99", name: "Ramesh Phirodia College of Architecture" },
    { code: "MH101", name: "School of Architecture, SSPU Pune" },
    { code: "MH102", name: "Vivekanand Education Society College of Architecture" },
    { code: "MH103", name: "D.Y. Patil College of Architecture, Talsande" },
    { code: "MH104", name: "Manohar Phalke College of Architecture" },
    { code: "MH107", name: "Solapur Education Society’s College of Architecture" },
    { code: "MH108", name: "Dayanand College of Architecture" },
    { code: "MH111", name: "Symbiosis School of Planning, Architecture and Design" },
    { code: "MH113", name: "Tatyasaheb Kore College of Architecture" },
    { code: "MH114", name: "Sipna School of Planning and Architecture" },
    { code: "MH117", name: "School of Architecture and Planning, VU Pune" },
    { code: "MH121", name: "Dept. of Architecture, NICMAR University" },
    { code: "MH122", name: "Adsul Architecture College" },
    { code: "ML01", name: "Dept. of Architecture, NEHU Shillong" },
    { code: "MP01", name: "Dept. of Architecture, MANIT Bhopal" },
    { code: "MP02", name: "Dept. of Architecture, MITS Gwalior" },
    { code: "MP04", name: "I.P.S. Academy’s School of Architecture" },
    { code: "MP06", name: "Hitkarini College of Architecture & Town Planning" },
    { code: "MP08", name: "Amity School of Architecture & Planning, Gwalior" },
    { code: "MP10", name: "School of Planning & Architecture, Bhopal" },
    { code: "MP11", name: "Faculty of Architecture, RKDF University" },
    { code: "MP12", name: "Shri Vaishnav Institute of Architecture" },
    { code: "MP14", name: "Institute of Architecture, Sage University" },
    { code: "MP16", name: "School of Architecture, RGPV Bhopal" },
    { code: "MP17", name: "School of Design, SSSUTMS" },
    { code: "MP18", name: "School of Architecture, VIT Bhopal University" },
    { code: "MP19", name: "Jagran School of Architecture" },
    { code: "MZ01", name: "Dept. of Planning and Architecture, Mizoram University" },
    { code: "OR01", name: "Faculty of Architecture and Design, OUTR" },
    { code: "OR02", name: "Piloo-Mody College of Architecture" },
    { code: "OR03", name: "School of Architecture and Planning, KIIT" },
    { code: "OR05", name: "SGI School of Architecture" },
    { code: "OR06", name: "Dept. of Architecture, NIT Rourkela" },
    { code: "OR07", name: "Faculty of Architecture, Sri Sri University" },
    { code: "OR09", name: "Dept. of Architecture, VSSUT Sambalpur" },
    { code: "PJ01", name: "Faculty of Physical Planning & Architecture, GNDU" },
    { code: "PJ02", name: "Giani Zail Singh School of Architecture & Planning" },
    { code: "PJ03", name: "Indo Global College of Architecture" },
    { code: "PJ04", name: "Chitkara School of Planning and Architecture" },
    { code: "PJ05", name: "College of Architecture, I.E.T. Bhaddal" },
    { code: "PJ06", name: "Lovely School of Architecture and Design" },
    { code: "PJ07", name: "RIMT College of Architecture" },
    { code: "PJ11", name: "University Institute of Architecture, Mohali" },
    { code: "PJ12", name: "Dept. of Architecture, IKGPTU Mohali" },
    { code: "PJ13", name: "CT Institute of Architecture and Planning" },
    { code: "PJ14", name: "School of Architecture, SBSSTC Firozpur" },
    { code: "PJ17", name: "GNDEC School of Architecture" },
    { code: "PJ18", name: "Soldier College of Architecture" },
    { code: "PJ19", name: "Amity School of Architecture and Planning, Mohali" },
    { code: "PY02", name: "School of Architecture, SMVEC Puducherry" },
    { code: "RJ01", name: "Dept. of Architecture and Planning, MNIT Jaipur" },
    { code: "RJ02", name: "Dept. of Architecture, MBM University" },
    { code: "RJ03", name: "Aayojan School of Architecture, Jaipur" },
    { code: "RJ05", name: "Amity School of Architecture and Planning, Jaipur" },
    { code: "RJ09", name: "School of Architecture, Apex University" },
    { code: "RJ10", name: "St. Wilfred’s Institute of Architecture, Ajmer" },
    { code: "RJ12", name: "School of Architecture and Design, Manipal Univ. Jaipur" },
    { code: "RJ14", name: "Faculty of Planning & Architecture, Poornima Univ." },
    { code: "RJ20", name: "Faculty of Architecture & Planning, VGU Jaipur" },
    { code: "RJ21", name: "School of Architecture, Banasthali Vidyapith" },
    { code: "RJ22", name: "College of Architecture, MLSU Udaipur" },
    { code: "RJ23", name: "Biyani Institute of Architecture and Design" },
    { code: "RJ24", name: "School of Architecture, RIET Jaipur" },
    { code: "RJ25", name: "School of Architecture, Jai Minesh Adivasi Univ." },
    { code: "TN01", name: "School of Architecture & Planning, Anna University" },
    { code: "TN02", name: "Faculty of Architecture, NIT Tiruchirappalli" },
    { code: "TN03", name: "School of Architecture, Adhiyamaan College of Eng." },
    { code: "TN05", name: "School of Arch. & Interior Design, SRM Institute" },
    { code: "TN07", name: "School of Architecture, Bharath Institute" },
    { code: "TN08", name: "School of Planning, Arch. and Design Excellence" },
    { code: "TN09", name: "School of Architecture, MSEC Kilakarai" },
    { code: "TN10", name: "School of Building and Environment, Sathyabama Univ." },
    { code: "TN11", name: "School of Architecture, Thiagarajar College of Eng." },
    { code: "TN12", name: "School of Architecture and Planning, Periyar Maniammai" },
    { code: "TN13", name: "MEASI Academy of Architecture" },
    { code: "TN15", name: "Tamilnadu School of Architecture" },
    { code: "TN16", name: "McGans Ooty School of Architecture" },
    { code: "TN18", name: "School of Architecture, Meenakshi College of Eng." },
    { code: "TN19", name: "Faculty of Architecture, Karpagam Academy" },
    { code: "TN20", name: "R.V.S. School of Architecture, Dindigul" },
    { code: "TN22", name: "Dept. of Architecture, EXCEL Engineering College" },
    { code: "TN23", name: "School of Architecture, Sri Sai Ranganathan Eng. College" },
    { code: "TN26", name: "School of Environment Architecture and Design, SRM" },
    { code: "TN28", name: "Crescent School of Architecture" },
    { code: "TN29", name: "Mohamed Sathak A.J. Academy of Architecture" },
    { code: "TN32", name: "C.A.R.E. School of Architecture" },
    { code: "TN34", name: "MARG Institute of Design and Architecture" },
    { code: "TN35", name: "Rajalakshmi School of Architecture" },
    { code: "TN37", name: "Aalim Muhammed Salegh Academy of Architecture" },
    { code: "TN39", name: "RVS-Padmavathy School of Architecture" },
    { code: "TN40", name: "Prime College of Architecture and Planning" },
    { code: "TN41", name: "Faculty of Architecture, Dr. M.G.R. University" },
    { code: "TN46", name: "Sasi Creative School of Architecture" },
    { code: "TN48", name: "St. Peters School of Architecture" },
    { code: "TN49", name: "School of Arch., St. Peters College of Eng. and Tech." },
    { code: "TN50", name: "School of Architecture, CIET Coimbatore" },
    { code: "TN51", name: "Sigma College of Architecture" },
    { code: "TN53", name: "Kalasalingam School of Architecture" },
    { code: "TN56", name: "Misrimal Navajee Munoth Jain School of Architecture" },
    { code: "TN58", name: "Park Institute of Architecture" },
    { code: "TN71", name: "Dept. of Architecture, Kongu Engineering College" },
    { code: "TN73", name: "Arul Tharum VPMM College of Architecture" },
    { code: "TN74", name: "School of Architecture, VIT University, Vellore" },
    { code: "TN75", name: "San Academy of Architecture" },
    { code: "TN77", name: "Prime Nest College of Architecture and Planning" },
    { code: "TN78", name: "Hindusthan School of Architecture" },
    { code: "TN79", name: "CAAD-Chennai Academy of Architecture and Design" },
    { code: "TN82", name: "Nehru School of Architecture" },
    { code: "TN90", name: "Sree Sastha School of Architecture and Planning" },
    { code: "TN91", name: "Rathinam School of Architecture" },
    { code: "TN93", name: "Immanuel Arasar College of Architecture" },
    { code: "TN94", name: "Rathinam School of Architecture & Design at TIPS" },
    { code: "TN95", name: "Papni School of Architecture" },
    { code: "TN96", name: "Chettinad School of Architecture" },
    { code: "TN97", name: "Saveetha College of Architecture and Design" },
    { code: "TN99", name: "PSG Institute of Architecture and Planning" },
    { code: "TN100", name: "School of Architecture, Mepco Schlenk Eng. College" },
    { code: "TN101", name: "Dhanalakshmi Srinivasan University School of Arch." },
    { code: "TN102", name: "Surya School of Architecture" },
    { code: "TN103", name: "Amrita School of Architecture" },
    { code: "TN104", name: "Dept. of Architecture, Kingston Engineering College" },
    { code: "TS01", name: "School of Planning and Architecture, JNTU Hyderabad" },
    { code: "TS02", name: "School of Architecture, CSI Institute of Tech." },
    { code: "TS03", name: "Sri Venkateswara College of Architecture" },
    { code: "TS04", name: "Vaishnavi School of Architecture and Planning" },
    { code: "TS06", name: "Deccan School of Planning and Architecture" },
    { code: "TS07", name: "School of Planning and Architecture, JNIAS" },
    { code: "TS08", name: "J.B.R. Architecture College" },
    { code: "TS09", name: "Aurora-S Design Academy" },
    { code: "TS10", name: "Aurora-s Design Institute" },
    { code: "TS11", name: "Ashoka School of Planning and Architecture" },
    { code: "TS14", name: "GITAM School of Architecture, Hyderabad" },
    { code: "TS15", name: "ICFAI School of Architecture" },
    { code: "TS16", name: "Woxsen School of Architecture and Planning" },
    { code: "UA01", name: "Dept. of Architecture & Planning, IIT Roorkee" },
    { code: "UA02", name: "DIT- Faculty of Architecture, DIT University" },
    { code: "UA06", name: "Dev Bhoomi School of Architecture" },
    { code: "UP01", name: "Faculty of Architecture, AKTU Lucknow" },
    { code: "UP02", name: "Faculty of Architecture, AMU Aligarh" },
    { code: "UP03", name: "School of Architecture & Planning, Apeejay Institute" },
    { code: "UP04", name: "School of Architecture & Planning, BBD University" },
    { code: "UP05", name: "Faculty of Architecture, Integral University" },
    { code: "UP06", name: "Amity School of Architecture & Planning, Noida" },
    { code: "UP06A", name: "Amity School of Architecture & Planning, Dubai" },
    { code: "UP07", name: "Amity School of Architecture & Design, Lucknow" },
    { code: "UP08", name: "School of Architecture, SDGI Global University" },
    { code: "UP09", name: "Institute of Architecture, Bundelkhand University" },
    { code: "UP10", name: "College of Architecture, MET Moradabad" },
    { code: "UP15", name: "ITM School of Architecture & Town Planning" },
    { code: "UP18", name: "Sharda School of Design, Architecture & Planning" },
    { code: "UP21", name: "School of Architecture, Delhi Technical Campus" },
    { code: "UP22", name: "Shri Ram School of Architecture" },
    { code: "UP31", name: "Purvanchal Institute of Architecture & Design" },
    { code: "UP34", name: "Sanskar College of Architecture & Planning" },
    { code: "UP35", name: "School of Architecture, Gautam Buddha University" },
    { code: "UP36", name: "Axis Institute of Architecture" },
    { code: "UP45", name: "Dept. of Architecture, Dayalbagh Educational Institute" },
    { code: "UP49", name: "Dept. of Architecture, Planning and Design, IIT BHU" },
    { code: "WB01", name: "Dept. of Architecture, IIEST Shibpur" },
    { code: "WB02", name: "Faculty of Architecture, IIT Kharagpur" },
    { code: "WB03", name: "Faculty of Architecture, Jadavpur University" },
    { code: "WB04", name: "Rani Rashmoni School of Architecture" },
    { code: "WB05", name: "Om Dayal School of Architecture" },
    { code: "WB06", name: "Techno India University, School of Architecture" },
    { code: "WB07", name: "Amity School of Architecture and Planning, Kolkata" },
    { code: "WB08", name: "Sister Nivedita University" },
];


export default function SignupPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [registerNumber, setRegisterNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [institution, setInstitution] = useState('');
  const [department, setDepartment] = useState('');
  const [role, setRole] = useState<UserRole>('Faculty');
  
  const [isLoading, setIsLoading] = useState(false);
  const { signup } = useAuth();
  const { toast } = useToast();
  
  const [popoverOpen, setPopoverOpen] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    const allFieldsFilled = name && email && password && confirmPassword && institution && department;
    const studentFieldsFilled = role === 'Student' ? !!registerNumber : true;

    if (!allFieldsFilled || !studentFieldsFilled) {
      toast({
        title: 'Signup Error',
        description: 'Please fill out all required fields.',
        variant: 'destructive',
      });
      return;
    }

    if (password !== confirmPassword) {
      toast({
        title: 'Signup Error',
        description: 'Passwords do not match.',
        variant: 'destructive',
      });
      return;
    }
    
    setIsLoading(true);
    try {
      await signup({ 
          name, 
          email, 
          institution, 
          department,
          password,
          role,
          registerNumber: role === 'Student' ? registerNumber : undefined,
      });
      // The signup function now handles redirection, so no need to do it here.
    } catch (error) {
      toast({
        title: 'Signup Failed',
        description:
          (error as Error).message ||
          'An unexpected error occurred. Please try again.',
        variant: 'destructive',
      });
      setIsLoading(false);
    }
  };
  
  const togglePasswordVisibility = () => setShowPassword(!showPassword);
  const toggleConfirmPasswordVisibility = () => setShowConfirmPassword(!showConfirmPassword);


  return (
      <Card
        className={cn(
          'w-full max-w-4xl shadow-xl transition-all duration-300 ease-in-out',
          isLoading ? 'scale-[1.02] opacity-80' : 'scale-100 opacity-100'
        )}
      >
        <CardHeader className="text-center">
            <div className="flex justify-center items-center gap-2">
                 <Image src="/images/Main_Logo.svg" alt="ESITA Logo" width={40} height={40} />
                <CardTitle className="text-3xl font-headline text-primary">
                    Create Your ESITA Account
                </CardTitle>
            </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                <div className="space-y-2">
                    <Label htmlFor="role-select">Select your role</Label>
                    <Select value={role} onValueChange={(value) => setRole(value as UserRole)}>
                        <SelectTrigger id="role-select">
                            <SelectValue placeholder="Select a role..." />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="Faculty">Instructor</SelectItem>
                            <SelectItem value="Student">Learner</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="name">Full Name</Label>
                  <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
                </div>
                 <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                </div>
                
                {role === 'Student' && (
                     <div className="space-y-2">
                        <Label htmlFor="registerNumber">Register Number / Roll Number</Label>
                        <Input
                            id="registerNumber"
                            value={registerNumber}
                            onChange={(e) => setRegisterNumber(e.target.value)}
                            required={role === 'Student'}
                        />
                     </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className="pr-10"
                    />
                     <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="absolute inset-y-0 right-0 h-full px-3 text-muted-foreground hover:bg-transparent"
                        onClick={togglePasswordVisibility}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                        {showPassword ? <EyeOff /> : <Eye />}
                    </Button>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirm Password</Label>
                  <div className="relative">
                    <Input
                      id="confirmPassword"
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      className="pr-10"
                    />
                     <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="absolute inset-y-0 right-0 h-full px-3 text-muted-foreground hover:bg-transparent"
                        onClick={toggleConfirmPasswordVisibility}
                        aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                    >
                        {showConfirmPassword ? <EyeOff /> : <Eye />}
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                    <Label htmlFor="institution">Institution</Label>
                    <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
                        <PopoverTrigger asChild>
                        <Button
                            variant="outline"
                            role="combobox"
                            aria-expanded={popoverOpen}
                            className="w-full justify-between"
                        >
                            <span className="truncate">
                                {institution
                                ? `${institutions.find((inst) => inst.name === institution)?.code ? `[${institutions.find((inst) => inst.name === institution)?.code}] ` : ''}${institution}`
                                : "Select an institution..."}
                            </span>
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-full p-0" style={{ minWidth: 'var(--radix-popover-trigger-width)' }}>
                        <Command>
                            <CommandInput placeholder="Search institution by name or code..." />
                            <CommandEmpty>No institution found.</CommandEmpty>
                            <CommandList>
                                <CommandGroup>
                                {institutions.map((inst) => (
                                    <CommandItem
                                    key={inst.code}
                                    value={`${inst.code} ${inst.name}`}
                                    onSelect={() => {
                                        setInstitution(inst.name === institution ? "" : inst.name)
                                        setPopoverOpen(false)
                                    }}
                                    >
                                    <Check className={cn("mr-2 h-4 w-4", institution === inst.name ? "opacity-100" : "opacity-0")} />
                                    <span>{`[${inst.code}] ${inst.name}`}</span>
                                    </CommandItem>
                                ))}
                                </CommandGroup>
                            </CommandList>
                        </Command>
                        </PopoverContent>
                    </Popover>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="department">Department</Label>
                  <Input id="department" value={department} onChange={(e) => setDepartment(e.target.value)} required />
                </div>
            </div>
            
            <div className="pt-4">
                <Button
                  type="submit"
                  className="w-full !mt-6"
                  disabled={isLoading}
                >
                  {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <UserPlus className="mr-2 h-4 w-4" />}
                  Sign Up
                </Button>
            </div>
          </form>
        </CardContent>
        <CardFooter className="flex flex-col items-center justify-center text-sm pt-6">
          <p>Already have an account?</p>
          <Button variant="link" asChild>
            <Link href="/login">Log in</Link>
          </Button>
        </CardFooter>
      </Card>
  );
}
